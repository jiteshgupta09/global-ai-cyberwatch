#!/usr/bin/env python3
"""
fetch_rss.py — Fault-tolerant public RSS / Atom feed collector.

Reads feed definitions from /data/sources.json. If any individual feed fails,
times out, or returns malformed XML, it logs the error and continues processing
all remaining feeds. Uses feedparser when installed and falls back cleanly to
Python's built-in xml.etree.ElementTree.

Standalone test:
    python3 scripts/fetch_rss.py --test
    python3 scripts/fetch_rss.py --source bleepingcomputer
"""

from __future__ import annotations

import argparse
import email.utils
import html
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

try:
    import feedparser  # type: ignore
except ImportError:
    feedparser = None

REPO_ROOT = Path(__file__).resolve().parent.parent
SOURCES_FILE = REPO_ROOT / "data" / "sources.json"
USER_AGENT = "GlobalAICyberWatch/1.0 (+https://github.com/; public RSS aggregator)"

REPUTABLE_PUBLISHERS: dict[str, int] = {
    "reuters": 92,
    "associated press": 91,
    "ap news": 91,
    "bloomberg": 90,
    "financial times": 90,
    "wall street journal": 90,
    "bbc": 88,
    "cnbc": 86,
    "the guardian": 86,
    "new york times": 88,
    "washington post": 87,
    "bleepingcomputer": 88,
    "the hacker news": 86,
    "securityweek": 86,
    "dark reading": 85,
    "cyberscoop": 86,
    "krebsonsecurity": 90,
    "the record": 86,
    "techcrunch": 84,
    "ars technica": 86,
    "the indian express": 86,
    "indian express": 86,
    "the economic times": 85,
    "economic times": 85,
    "economictimes": 85,
    "times of india": 83,
    "the times of india": 83,
    "the hindu": 86,
    "businessline": 84,
    "livemint": 85,
    "mint": 85,
    "business standard": 85,
    "moneycontrol": 84,
    "fortune india": 85,
    "ndtv": 83,
    "ndtv profit": 84,
    "gadgets 360": 83,
    "gadgets360": 83,
    "news on air": 88,
    "newsonair": 88,
    "news18": 83,
    "india today": 83,
    "firstpost": 82,
    "al jazeera": 86,
    "dw.com": 87,
    "the federal": 82,
    "forbes": 84,
    "zdnet": 84,
    "hindustan times": 84,
    "cnbctv18": 85,
    "cnbc tv18": 85,
    "cnbc-tv18": 85,
    "etcio": 84,
    "etciso": 84,
    "medianama": 83,
    "inc42": 82,
    "press trust of india": 88,
    "pti": 88,
}


def _score_publisher(publisher: str, default_score: int) -> int:
    lower = (publisher or "").strip().lower()
    for key, score in REPUTABLE_PUBLISHERS.items():
        if key in lower:
            return score
    return default_score


def _clean_aggregator_title(title: str, source_name: str) -> str:
    if not source_name:
        return title
    suffix = f" - {source_name}"
    if title.endswith(suffix):
        return title[: -len(suffix)].strip()
    return title


def _strip_html(text: str | None) -> str:
    if not text:
        return ""
    unescaped = html.unescape(text)
    cleaned = re.sub(r"<[^>]+>", " ", unescaped)
    return re.sub(r"\s+", " ", cleaned).strip()[:1200]


def _parse_date(raw: str | None) -> str | None:
    if not raw:
        return None
    raw = raw.strip()
    try:
        dt = email.utils.parsedate_to_datetime(raw)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:  # noqa: BLE001
        pass

    normalized = raw.replace("Z", "+00:00")
    try:
        dt = datetime.fromisoformat(normalized)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:  # noqa: BLE001
        return None


def _local_name(tag: str) -> str:
    return tag.rsplit("}", 1)[-1].lower() if "}" in tag else tag.lower()


def _parse_xml_stdlib(raw_bytes: bytes) -> list[dict[str, Any]]:
    """Minimal RSS 2.0 / Atom parser using Python stdlib only."""
    root = ET.fromstring(raw_bytes)
    entries: list[dict[str, Any]] = []

    for elem in root.iter():
        tag = _local_name(elem.tag)
        if tag not in ("item", "entry"):
            continue
        title = ""
        link = ""
        summary = ""
        pub_date = None
        source_name = ""

        for child in elem:
            ctag = _local_name(child.tag)
            text = (child.text or "").strip()
            if ctag == "title" and not title:
                title = _strip_html(text)
            elif ctag == "link":
                href = child.attrib.get("href", "").strip()
                if href and (not link or child.attrib.get("rel", "alternate") == "alternate"):
                    link = href
                elif text and not link:
                    link = text
            elif ctag in ("description", "summary", "content") and not summary:
                summary = _strip_html(text)
            elif ctag in ("pubdate", "published", "updated", "date") and not pub_date:
                pub_date = _parse_date(text)
            elif ctag == "source" and not source_name:
                source_name = _strip_html(text)

        if title and link:
            entries.append(
                {
                    "title": title,
                    "url": link,
                    "description": summary,
                    "published_at": pub_date,
                    "source_name": source_name,
                }
            )
    return entries


def _fetch_single_feed(feed: dict[str, Any], timeout: int = 20) -> list[dict[str, Any]]:
    url = (feed.get("url") or "").strip()
    if not url:
        return []

    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw_bytes = resp.read()

    if feedparser is not None:
        parsed = feedparser.parse(raw_bytes)
        items: list[dict[str, Any]] = []
        for entry in parsed.entries:
            title = _strip_html(entry.get("title", ""))
            link = (entry.get("link") or "").strip()
            summary = _strip_html(entry.get("summary") or entry.get("description") or "")
            pub_raw = entry.get("published") or entry.get("updated") or None
            source_obj = entry.get("source")
            source_name = ""
            if isinstance(source_obj, dict):
                source_name = _strip_html(source_obj.get("title", ""))
            if title and link:
                items.append(
                    {
                        "title": title,
                        "url": link,
                        "description": summary,
                        "published_at": _parse_date(pub_raw),
                        "source_name": source_name,
                    }
                )
        if items:
            return items

    return _parse_xml_stdlib(raw_bytes)


def fetch_all_rss(
    sources_path: Path = SOURCES_FILE,
    only_source_id: str | None = None,
    max_items_per_feed: int = 40,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """
    Fetch all enabled RSS feeds from sources.json.
    Returns (articles, health_report).
    """
    if not sources_path.exists():
        raise FileNotFoundError(f"Sources configuration not found: {sources_path}")

    config = json.loads(sources_path.read_text(encoding="utf-8"))
    feeds = [
        f
        for f in config.get("rss_feeds", [])
        if f.get("enabled") and f.get("url")
    ]
    if only_source_id:
        feeds = [f for f in feeds if f.get("id") == only_source_id]

    articles: list[dict[str, Any]] = []
    source_health: dict[str, dict[str, Any]] = {}
    succeeded = 0
    failed = 0
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    for feed in feeds:
        fid = feed["id"]
        fname = feed["name"]
        print(f"[RSS] Fetching '{fname}' ({feed['url']})...")
        try:
            items = _fetch_single_feed(feed)[:max_items_per_feed]
            succeeded += 1
            is_aggregator = feed.get("category") == "aggregator"
            base_cred = int(feed.get("credibility_score", 80))
            for item in items:
                resolved_source = (item.get("source_name") or "").strip() if is_aggregator else ""
                publisher_name = resolved_source or fname
                item_title = _clean_aggregator_title(item["title"], resolved_source) if is_aggregator else item["title"]
                desc = item["description"]
                if is_aggregator and desc and item_title[:40].lower() in desc.lower():
                    desc = ""
                cred_score = _score_publisher(publisher_name, base_cred) if is_aggregator else base_cred
                articles.append(
                    {
                        "title": item_title,
                        "url": item["url"],
                        "description": desc,
                        "published_at": item["published_at"],
                        "publisher": publisher_name,
                        "source_country_hint": None,
                        "source_type": feed.get("source_type", "news_publication"),
                        "credibility_score": cred_score,
                        "discovery_channel": f"rss:{fid}",
                        "query_id": fid,
                    }
                )
            source_health[fid] = {
                "name": fname,
                "status": "ok",
                "items_fetched": len(items),
                "last_checked_at": now_iso,
                "error": None,
            }
            print(f"[RSS]   -> {len(items)} items fetched.")
        except Exception as exc:  # noqa: BLE001
            failed += 1
            err_msg = str(exc)[:240]
            source_health[fid] = {
                "name": fname,
                "status": "error",
                "items_fetched": 0,
                "last_checked_at": now_iso,
                "error": err_msg,
            }
            print(f"[RSS]   -> ERROR (continuing): {err_msg}", file=sys.stderr)

    overall_status = "ok"
    if feeds and succeeded == 0:
        overall_status = "error"
    elif failed > 0:
        overall_status = "partial"

    return articles, {
        "status": overall_status,
        "feeds_checked": len(feeds),
        "feeds_succeeded": succeeded,
        "feeds_failed": failed,
        "articles": len(articles),
        "source_health": source_health,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch configured public cybersecurity RSS feeds")
    parser.add_argument("--test", action="store_true", help="Test all enabled RSS feeds and print report")
    parser.add_argument("--source", default=None, help="Test a single feed id from data/sources.json")
    parser.add_argument("--max-items", type=int, default=5 if "--test" in sys.argv else 40)
    args = parser.parse_args()

    articles, report = fetch_all_rss(only_source_id=args.source, max_items_per_feed=args.max_items)
    print("\n--- RSS FETCH SUMMARY ---")
    print(json.dumps({k: v for k, v in report.items() if k != "source_health"}, indent=2))
    print("\nPer-feed status:")
    for fid, info in report["source_health"].items():
        status_label = "OK" if info["status"] == "ok" else "FAILED"
        extra = f"({info['items_fetched']} items)" if info["status"] == "ok" else f"({info['error']})"
        print(f"  - [{status_label}] {fid}: {extra}")
    if args.test and articles:
        print(f"\nFirst article sample: [{articles[0]['publisher']}] {articles[0]['title']}")
        print(f"  URL: {articles[0]['url']}")
    return 0 if report["status"] != "error" else 1


if __name__ == "__main__":
    raise SystemExit(main())
