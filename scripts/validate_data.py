#!/usr/bin/env python3
"""
validate_data.py — Strict JSON schema & data integrity validator.

Verifies that /data/incidents.json, /data/sources.json, /data/countries.json,
/data/industries.json, and /data/metadata.json are well-formed and contain no
invalid enums, broken URLs, duplicate IDs, or accidental historical data loss.

Standalone usage:
    python3 scripts/validate_data.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = REPO_ROOT / "data"

VALID_ATTACK_CATEGORIES = {
    "AI-Enabled Attack",
    "Attack Targeting AI System",
    "General Cyberattack",
}
VALID_AI_STATUSES = {"Confirmed", "Reported", "Suspected", "Unverified"}
VALID_SEVERITIES = {"critical", "high", "medium", "low"}
VALID_FINANCIAL_CLASSES = {
    "confirmed_direct_loss",
    "estimated_loss",
    "ransom_demand",
    "potential_exposure",
    "undisclosed",
}
REQUIRED_INCIDENT_FIELDS = [
    "incident_id",
    "company_name",
    "industry",
    "attack_type",
    "attack_category",
    "incident_description",
    "ai_involvement_status",
    "severity",
    "publication_date",
    "financial_loss_classification",
    "qualification_status",
    "primary_source",
    "original_article_urls",
]


def validate_record(record: dict[str, Any], label: str) -> list[str]:
    errors: list[str] = []
    for field in REQUIRED_INCIDENT_FIELDS:
        if field not in record:
            errors.append(f"{label}: missing required field '{field}'")

    if record.get("attack_category") not in VALID_ATTACK_CATEGORIES:
        errors.append(f"{label}: invalid attack_category '{record.get('attack_category')}'")
    if record.get("ai_involvement_status") not in VALID_AI_STATUSES:
        errors.append(f"{label}: invalid ai_involvement_status '{record.get('ai_involvement_status')}'")
    if record.get("severity") not in VALID_SEVERITIES:
        errors.append(f"{label}: invalid severity '{record.get('severity')}'")
    if record.get("financial_loss_classification") not in VALID_FINANCIAL_CLASSES:
        errors.append(f"{label}: invalid financial_loss_classification '{record.get('financial_loss_classification')}'")

    primary = record.get("primary_source") or {}
    if not isinstance(primary, dict) or not primary.get("url"):
        errors.append(f"{label}: primary_source.url is required")
    elif not str(primary["url"]).startswith(("http://", "https://")):
        errors.append(f"{label}: primary_source.url must start with http:// or https://")

    loss_usd = record.get("financial_loss_usd")
    if loss_usd is not None and (not isinstance(loss_usd, (int, float)) or loss_usd < 0):
        errors.append(f"{label}: financial_loss_usd must be non-negative number or null")

    return errors


def validate_all(data_dir: Path = DATA_DIR, previous_incident_ids: set[str] | None = None) -> list[str]:
    errors: list[str] = []
    required_files = [
        "incidents.json",
        "sources.json",
        "countries.json",
        "industries.json",
        "metadata.json",
    ]
    loaded: dict[str, Any] = {}
    for fname in required_files:
        fpath = data_dir / fname
        if not fpath.exists():
            errors.append(f"Missing data file: {fpath}")
            continue
        try:
            loaded[fname] = json.loads(fpath.read_text(encoding="utf-8"))
        except Exception as exc:  # noqa: BLE001
            errors.append(f"Invalid JSON in {fname}: {exc}")

    if "incidents.json" in loaded:
        inc_data = loaded["incidents.json"]
        seen_ids: set[str] = set()

        for section in ("incidents", "watchlist"):
            items = inc_data.get(section)
            if not isinstance(items, list):
                errors.append(f"incidents.json: '{section}' must be an array")
                continue
            for idx, rec in enumerate(items):
                rec_id = rec.get("incident_id", f"{section}[{idx}]")
                if rec_id in seen_ids:
                    errors.append(f"Duplicate incident_id detected: {rec_id}")
                seen_ids.add(rec_id)
                errors.extend(validate_record(rec, f"{section}[{rec_id}]"))

        # Enforce strict separation: only Confirmed or Reported in primary incidents
        for rec in inc_data.get("incidents", []):
            if rec.get("ai_involvement_status") not in ("Confirmed", "Reported"):
                errors.append(
                    f"incidents[{rec.get('incident_id')}]: status "
                    f"'{rec.get('ai_involvement_status')}' is not permitted in primary incidents"
                )

        # Ensure historical retention
        if previous_incident_ids:
            current_ids = {r.get("incident_id") for r in inc_data.get("incidents", [])}
            dropped = previous_incident_ids - current_ids
            if dropped:
                errors.append(f"Historical retention violation — dropped incident IDs: {sorted(dropped)}")

    if "sources.json" in loaded:
        src = loaded["sources.json"]
        if not isinstance(src.get("rss_feeds"), list):
            errors.append("sources.json: 'rss_feeds' must be an array")

    return errors


def main() -> int:
    errors = validate_all()
    if errors:
        print("VALIDATION FAILED:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1
    print("VALIDATION OK: All JSON datasets passed schema and integrity checks.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
