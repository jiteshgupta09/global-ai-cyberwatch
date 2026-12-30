#!/usr/bin/env python3
"""
fetch_gdelt.py — Keyless GDELT DOC 2.0 API article discovery module.

Official endpoint: https://api.gdeltproject.org/api/v2/doc/doc
No API key required. Respects GDELT rate limits (minimum 5+ seconds between
requests) with retry/backoff on HTTP 429 or transient network errors.

Standalone test:
    python3 scripts/fetch_gdelt.py --test
    python3 scripts/fetch_gdelt.py --timespan 7d --max-records 15
"""

from __future__ import annotations

import argparse
import json
import random
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPUTABLE_DOMAIN_SCORES: dict[str, int] = {
    "reuters.com": 92,
    "apnews.com": 91,
    "bloomberg.com": 90,
    "ft.com": 90,
    "wsj.com": 90,
    "bbc.com": 88,
    "bbc.co.uk": 88,
    "cnbc.com": 86,
    "theguardian.com": 86,
    "nytimes.com": 88,
    "washingtonpost.com": 87,
    "bleepingcomputer.com": 88,
    "thehackernews.com": 86,
    "securityweek.com": 86,
    "darkreading.com": 85,
    "cyberscoop.com": 86,
    "krebsonsecurity.com": 90,
    "techcrunch.com": 84,
    "therecord.media": 86,
    "indianexpress.com": 86,
    "economictimes.indiatimes.com": 85,
    "timesofindia.indiatimes.com": 83,
    "thehindu.com": 86,
    "livemint.com": 85,
    "business-standard.com": 85,
    "moneycontrol.com": 84,
    "fortuneindia.com": 85,
    "ndtv.com": 83,
    "thefederal.com": 82,
    "forbes.com": 84,
    "zdnet.com": 84,
    "arstechnica.com": 86,
}


def _score_domain(domain: str) -> int:
    clean = (domain or "").strip().lower().removeprefix("www.")
    for key, score in REPUTABLE_DOMAIN_SCORES.items():
        if clean == key or clean.endswith("." + key):
            return score
    return 78

REPO_ROOT = Path(__file__).resolve().parent.parent
SOURCES_FILE = REPO_ROOT / "data" / "sources.json"
USER_AGENT = "GlobalAICyberWatch/1.0 (+https://github.com/; keyless public research feed)"


def _parse_gdelt_date(raw: str | None) -> str | None:
    """Convert GDELT seendate (YYYYMMDDTHHMMSSZ) to ISO-8601 UTC string."""
    if not raw:
        return None
    cleaned = raw.strip()
    for fmt in ("%Y%m%dT%H%M%SZ", "%Y%m%d%H%M%S", "%Y-%m-%dT%H:%M:%SZ"):
        try:
            dt = datetime.strptime(cleaned, fmt).replace(tzinfo=timezone.utc)
            return dt.strftime("%Y-%m-%dT%H:%M:%SZ")
        except ValueError:
            continue
    return None


def _retry_delay(attempt: int, retry_after: str | None = None) -> float:
    if retry_after:
        try:
            parsed = float(retry_after.strip())
            if 1 <= parsed <= 60:
                return parsed + random.uniform(1.0, 3.0)
        except ValueError:
            pass
    schedule = [12.0, 24.0, 40.0, 55.0]
    base = schedule[min(attempt - 1, len(schedule) - 1)]
    return base + random.uniform(1.0, 4.5)


def _http_get_json(url: str, timeout: int = 25, max_retries: int = 4) -> dict[str, Any]:
    """Fetch JSON with Retry-After and jittered exponential backoff on 429 / 5xx errors."""
    last_error: Exception | None = None
    for attempt in range(1, max_retries + 1):
        try:
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": USER_AGENT,
                    "Accept": "application/json",
                },
            )
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                body = resp.read().decode("utf-8", errors="replace").strip()
                if not body:
                    return {"articles": []}
                if body.startswith("<"):
                    raise ValueError(f"GDELT returned HTML/XML instead of JSON: {body[:120]}")
                lower_body = body.lower()
                if "please limit requests" in lower_body or "one every 5 seconds" in lower_body:
                    wait_seconds = _retry_delay(attempt)
                    last_error = ValueError(f"GDELT rate limit banner received: {body[:140]}")
                    print(
                        f"[GDELT] Plain-text rate limit notice (attempt {attempt}/{max_retries}). "
                        f"Waiting {wait_seconds:.1f}s...",
                        file=sys.stderr,
                    )
                    time.sleep(wait_seconds)
                    continue
                return json.loads(body)
        except urllib.error.HTTPError as exc:
            last_error = exc
            if exc.code == 429:
                retry_hdr = exc.headers.get("Retry-After") if exc.headers else None
                wait_seconds = _retry_delay(attempt, retry_hdr)
                print(
                    f"[GDELT] HTTP 429 rate limit hit (attempt {attempt}/{max_retries}). "
                    f"Waiting {wait_seconds:.1f}s...",
                    file=sys.stderr,
                )
                time.sleep(wait_seconds)
                continue
            if 500 <= exc.code < 600:
                wait_seconds = 5.0 * attempt + random.uniform(0.5, 2.0)
                print(
                    f"[GDELT] Server error {exc.code} (attempt {attempt}/{max_retries}). "
                    f"Waiting {wait_seconds:.1f}s...",
                    file=sys.stderr,
                )
                time.sleep(wait_seconds)
                continue
            raise
        except Exception as exc:  # noqa: BLE001
            last_error = exc
            wait_seconds = _retry_delay(attempt)
            print(
                f"[GDELT] Request error on attempt {attempt}/{max_retries}: {exc}. "
                f"Retrying in {wait_seconds:.1f}s...",
                file=sys.stderr,
            )
            time.sleep(wait_seconds)
    raise RuntimeError(f"GDELT request failed after {max_retries} attempts: {last_error}")


def build_gdelt_url(
    endpoint: str,
    query: str,
    timespan: str = "24h",
    max_records: int = 50,
) -> str:
    params = {
        "query": query,
        "mode": "artlist",
        "format": "json",
        "timespan": timespan,
        "maxrecords": str(max(1, min(250, max_records))),
        "sort": "datedesc",
    }
    return f"{endpoint}?{urllib.parse.urlencode(params)}"


def fetch_gdelt_articles(
    sources_path: Path = SOURCES_FILE,
    timespan: str | None = None,
    max_records: int | None = None,
    limit_queries: int | None = None,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """
    Query GDELT DOC 2.0 API for configured AI cyberattack search queries.

    Returns (articles, status_summary).
    """
    if not sources_path.exists():
        raise FileNotFoundError(f"Sources configuration not found: {sources_path}")

    config = json.loads(sources_path.read_text(encoding="utf-8"))
    gdelt_cfg = config.get("gdelt", {})
    if not gdelt_cfg.get("enabled", True):
        return [], {"status": "disabled", "queries_run": 0, "queries_failed": 0, "articles": 0, "errors": []}

    endpoint = gdelt_cfg.get("endpoint", "https://api.gdeltproject.org/api/v2/doc/doc")
    effective_timespan = timespan or gdelt_cfg.get("default_timespan", "24h")
    effective_max = max_records or int(gdelt_cfg.get("max_records_per_query", 50))
    interval = max(5.0, float(gdelt_cfg.get("min_request_interval_seconds", 5.5)))
    queries = gdelt_cfg.get("queries", [])
    if limit_queries is not None:
        queries = queries[:limit_queries]

    collected: list[dict[str, Any]] = []
    seen_urls: set[str] = set()
    errors: list[str] = []
    queries_ok = 0

    for idx, q in enumerate(queries):
        if idx > 0:
            time.sleep(interval)

        q_id = q.get("id", f"query_{idx}")
        q_label = q.get("label", q_id)
        q_str = q.get("query", "")
        if not q_str:
            continue

        url = build_gdelt_url(endpoint, q_str, effective_timespan, effective_max)
        print(f"[GDELT] Querying '{q_label}' (timespan={effective_timespan}, max={effective_max})...")

        try:
            payload = _http_get_json(url)
            raw_articles = payload.get("articles") or []
            queries_ok += 1
            added = 0
            for art in raw_articles:
                article_url = (art.get("url") or "").strip()
                title = (art.get("title") or "").strip()
                if not article_url or not title:
                    continue
                if article_url in seen_urls:
                    continue
                seen_urls.add(article_url)
                domain_name = (art.get("domain") or "GDELT Discovered Publisher").strip()
                collected.append(
                    {
                        "title": title,
                        "url": article_url,
                        "description": "",
                        "published_at": _parse_gdelt_date(art.get("seendate")),
                        "publisher": domain_name,
                        "source_country_hint": (art.get("sourcecountry") or "").strip() or None,
                        "source_type": "news_publication",
                        "credibility_score": _score_domain(domain_name),
                        "discovery_channel": "gdelt_doc_2_0",
                        "query_id": q_id,
                    }
                )
                added += 1
            print(f"[GDELT]   -> {len(raw_articles)} returned, {added} unique added.")
        except Exception as exc:  # noqa: BLE001
            msg = f"{q_id}: {exc}"
            errors.append(msg)
            print(f"[GDELT]   -> ERROR: {msg}", file=sys.stderr)

    status = "ok"
    if queries_ok == 0 and errors:
        status = "error"
    elif errors:
        status = "partial"

    return collected, {
        "status": status,
        "queries_run": len(queries),
        "queries_succeeded": queries_ok,
        "queries_failed": len(errors),
        "articles": len(collected),
        "errors": errors,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch AI cyberattack articles from GDELT DOC 2.0 API")
    parser.add_argument("--test", action="store_true", help="Run quick test (1 query, max 10 records)")
    parser.add_argument("--timespan", default=None, help="GDELT timespan e.g. 24h, 7d, 30d")
    parser.add_argument("--max-records", type=int, default=None, help="Max articles per query (1-250)")
    parser.add_argument("--json", action="store_true", help="Print sample articles as JSON")
    args = parser.parse_args()

    articles, summary = fetch_gdelt_articles(
        timespan=args.timespan or ("7d" if args.test else None),
        max_records=args.max_records or (10 if args.test else None),
        limit_queries=1 if args.test else None,
    )

    print("\n--- GDELT FETCH SUMMARY ---")
    print(json.dumps(summary, indent=2))
    if args.json:
        print(json.dumps(articles[:10], indent=2))
    elif articles:
        print("\nSample headlines:")
        for item in articles[:5]:
            print(f"  - [{item['publisher']}] {item['title']}")
            print(f"    URL: {item['url']}")
            print(f"    Date: {item['published_at']}")
    return 0 if summary["status"] != "error" else 1


if __name__ == "__main__":
    raise SystemExit(main())
