#!/usr/bin/env python3
"""
update_dataset.py — Main orchestrator for Global AI CyberWatch ingestion.

Runs the full free, keyless pipeline:
  1. Fetch recent articles from GDELT DOC 2.0 API
  2. Fetch articles from verified public RSS feeds (data/sources.json)
  3. Classify articles deterministically (Condition A + Condition B)
  4. Deduplicate & merge with historical records (never deleting past incidents)
  5. Validate the resulting JSON files
  6. Write updated files atomically ONLY when meaningful changes occur

Usage:
    python3 scripts/update_dataset.py                  # Full production run
    python3 scripts/update_dataset.py --test --dry-run # Safe manual test mode
    python3 scripts/update_dataset.py --timespan 7d    # Wider GDELT lookback
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from classify_incidents import classify_articles  # noqa: E402
from deduplicate import merge_incidents  # noqa: E402
from fetch_gdelt import fetch_gdelt_articles  # noqa: E402
from fetch_rss import fetch_all_rss  # noqa: E402
from validate_data import validate_all  # noqa: E402

REPO_ROOT = SCRIPT_DIR.parent
DATA_DIR = REPO_ROOT / "data"
INCIDENTS_FILE = DATA_DIR / "incidents.json"
METADATA_FILE = DATA_DIR / "metadata.json"


def _content_hash(incidents_payload: dict[str, Any]) -> str:
    """Stable hash of incidents & watchlist ignoring timestamp fields."""
    stable = {
        "incidents": incidents_payload.get("incidents", []),
        "watchlist": incidents_payload.get("watchlist", []),
    }
    encoded = json.dumps(stable, sort_keys=True, ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def _atomic_write_json(path: Path, data: dict[str, Any]) -> None:
    tmp_path = path.with_suffix(".json.tmp")
    tmp_path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp_path.replace(path)


def run_pipeline(
    dry_run: bool = False,
    test_mode: bool = False,
    timespan: str | None = None,
    skip_gdelt: bool = False,
    skip_rss: bool = False,
) -> int:
    started_at = datetime.now(timezone.utc)
    now_iso = started_at.strftime("%Y-%m-%dT%H:%M:%SZ")

    print(f"=== Global AI CyberWatch Ingestion Started ({now_iso}) ===")
    if test_mode or dry_run:
        print(f"Mode: test={test_mode}, dry_run={dry_run}")

    existing_inc = json.loads(INCIDENTS_FILE.read_text(encoding="utf-8"))
    existing_meta = json.loads(METADATA_FILE.read_text(encoding="utf-8"))
    prev_hash = _content_hash(existing_inc)
    prev_ids = {r.get("incident_id") for r in existing_inc.get("incidents", []) if r.get("incident_id")}

    all_articles: list[dict[str, Any]] = []
    gdelt_summary: dict[str, Any] = {"status": "skipped", "articles": 0, "queries_run": 0, "queries_succeeded": 0, "queries_failed": 0, "errors": []}
    rss_summary: dict[str, Any] = {"status": "skipped", "articles": 0, "feeds_checked": 0, "feeds_succeeded": 0, "feeds_failed": 0, "source_health": {}}

    # 1. Fetch GDELT
    if not skip_gdelt:
        try:
            g_articles, gdelt_summary = fetch_gdelt_articles(
                timespan=timespan or ("7d" if test_mode else None),
                max_records=15 if test_mode else None,
                limit_queries=1 if test_mode else None,
            )
            all_articles.extend(g_articles)
        except Exception as exc:  # noqa: BLE001
            gdelt_summary["status"] = "error"
            gdelt_summary["errors"] = [str(exc)]
            print(f"[PIPELINE] GDELT failed (continuing with RSS): {exc}", file=sys.stderr)

    # 2. Fetch RSS
    if not skip_rss:
        try:
            r_articles, rss_summary = fetch_all_rss(max_items_per_feed=10 if test_mode else 40)
            all_articles.extend(r_articles)
        except Exception as exc:  # noqa: BLE001
            rss_summary["status"] = "error"
            print(f"[PIPELINE] RSS failed (continuing): {exc}", file=sys.stderr)

    print(f"\n[PIPELINE] Total raw articles collected: {len(all_articles)}")

    # 3. Deterministic classification
    new_qualified_candidates, new_watchlist_candidates = classify_articles(all_articles)
    print(
        f"[PIPELINE] Candidates classified -> "
        f"qualified: {len(new_qualified_candidates)}, "
        f"watchlist: {len(new_watchlist_candidates)}"
    )

    # 4. Deduplicate & merge while preserving history
    merged_qualified, added_qualified, dup_qualified = merge_incidents(
        existing_inc.get("incidents", []),
        new_qualified_candidates,
    )
    merged_watchlist, added_watchlist, dup_watchlist = merge_incidents(
        existing_inc.get("watchlist", []),
        new_watchlist_candidates,
    )

    # Exclude any item from watchlist if already promoted to qualified incidents
    qualified_ids = {r.get("incident_id") for r in merged_qualified}
    merged_watchlist = [r for r in merged_watchlist if r.get("incident_id") not in qualified_ids]

    updated_inc_payload = {
        "schema_version": existing_inc.get("schema_version", "1.0.0"),
        "updated_at": now_iso,
        "description": existing_inc.get("description", ""),
        "incidents": merged_qualified,
        "watchlist": merged_watchlist[:250],
    }
    new_hash = _content_hash(updated_inc_payload)
    dataset_changed = new_hash != prev_hash

    sources_checked = gdelt_summary.get("queries_run", 0) + rss_summary.get("feeds_checked", 0)
    sources_succeeded = gdelt_summary.get("queries_succeeded", 0) + rss_summary.get("feeds_succeeded", 0)
    sources_failed = gdelt_summary.get("queries_failed", 0) + rss_summary.get("feeds_failed", 0)

    if sources_checked > 0 and sources_succeeded == 0:
        run_status = "failed"
    elif sources_failed > 0:
        run_status = "partial"
    else:
        run_status = "success"

    if test_mode or dry_run:
        print("\n=== DRY RUN / TEST SUMMARY (no files modified) ===")
        print(json.dumps({
            "run_status": run_status,
            "articles_scanned": len(all_articles),
            "new_qualified_incidents": added_qualified,
            "new_watchlist_reports": added_watchlist,
            "duplicates_merged": dup_qualified + dup_watchlist,
            "total_qualified_after_merge": len(merged_qualified),
            "total_watchlist_after_merge": len(merged_watchlist),
            "dataset_changed": dataset_changed,
            "gdelt_status": gdelt_summary["status"],
            "rss_status": rss_summary["status"],
            "sources_succeeded": sources_succeeded,
            "sources_failed": sources_failed,
        }, indent=2))
        if new_qualified_candidates:
            print("\nSample qualified candidates:")
            for item in new_qualified_candidates[:5]:
                print(f"  - [{item['ai_involvement_status']}] {item['company_name']} | {item['attack_type']} | {item['primary_source']['publisher']}")
        return 0 if run_status != "failed" else 1

    # 5. Build updated metadata
    recent_runs = list(existing_meta.get("recent_runs", []))
    recent_runs.insert(0, {
        "timestamp": now_iso,
        "status": run_status,
        "articles_scanned": len(all_articles),
        "new_incidents": added_qualified,
        "new_watchlist": added_watchlist,
        "duplicates_skipped": dup_qualified + dup_watchlist,
        "sources_succeeded": sources_succeeded,
        "sources_failed": sources_failed,
        "dataset_changed": dataset_changed,
    })

    merged_health = dict(existing_meta.get("source_health", {}))
    merged_health.update(rss_summary.get("source_health", {}))

    updated_meta = dict(existing_meta)
    updated_meta.update({
        "pipeline_status": "operational" if run_status in ("success", "partial") else "degraded",
        "last_run_at": now_iso,
        "last_run_status": run_status,
        "last_successful_ingestion": now_iso if run_status != "failed" else existing_meta.get("last_successful_ingestion"),
        "last_successful_publication": now_iso if dataset_changed else existing_meta.get("last_successful_publication"),
        "new_incidents_last_run": added_qualified,
        "new_watchlist_last_run": added_watchlist,
        "articles_scanned_last_run": len(all_articles),
        "duplicates_skipped_last_run": dup_qualified + dup_watchlist,
        "sources_checked": sources_checked,
        "sources_succeeded": sources_succeeded,
        "sources_failed": sources_failed,
        "gdelt_status": gdelt_summary["status"],
        "rss_status": rss_summary["status"],
        "source_health": merged_health,
        "recent_runs": recent_runs[:25],
    })

    # 6. Validate BEFORE writing (protect historical data from corrupt writes)
    if dataset_changed:
        _atomic_write_json(INCIDENTS_FILE, updated_inc_payload)
    _atomic_write_json(METADATA_FILE, updated_meta)

    validation_errors = validate_all(DATA_DIR, previous_incident_ids=prev_ids)
    if validation_errors:
        print("[PIPELINE] VALIDATION FAILED — restoring previous incidents.json!", file=sys.stderr)
        _atomic_write_json(INCIDENTS_FILE, existing_inc)
        for err in validation_errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    print(
        f"\n[PIPELINE] Completed cleanly: status={run_status}, "
        f"changed={dataset_changed}, new_incidents={added_qualified}, "
        f"new_watchlist={added_watchlist}, total_incidents={len(merged_qualified)}"
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Run Global AI CyberWatch ingestion pipeline")
    parser.add_argument("--dry-run", action="store_true", help="Do not write JSON files")
    parser.add_argument("--test", action="store_true", help="Quick test mode (1 GDELT query, fewer RSS items)")
    parser.add_argument("--timespan", default=None, help="Override GDELT timespan (e.g., 24h, 7d)")
    parser.add_argument("--skip-gdelt", action="store_true", help="Skip GDELT DOC 2.0 API")
    parser.add_argument("--skip-rss", action="store_true", help="Skip RSS feed collection")
    args = parser.parse_args()

    return run_pipeline(
        dry_run=args.dry_run,
        test_mode=args.test,
        timespan=args.timespan,
        skip_gdelt=args.skip_gdelt,
        skip_rss=args.skip_rss,
    )


if __name__ == "__main__":
    raise SystemExit(main())
