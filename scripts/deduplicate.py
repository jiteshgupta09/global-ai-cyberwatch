#!/usr/bin/env python3
"""
deduplicate.py — URL normalization & incident similarity deduplicator.

Merges multiple news reports covering the same incident into a single record
so financial losses and incident counts are NEVER double-counted across
different publishers. Always retains historical records.
"""

from __future__ import annotations

import re
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

STOPWORDS = {
    "the", "and", "for", "with", "that", "from", "into", "over", "after",
    "amid", "says", "said", "report", "reports", "reported", "new", "how",
    "why", "who", "what", "when", "where", "are", "was", "were", "has", "have",
    "its", "their", "his", "her", "this", "that", "about", "more", "than",
    "could", "would", "will", "via", "using", "used",
}

SOURCE_PRIORITY = {
    "official_disclosure": 4,
    "government_advisory": 3,
    "regulatory_filing": 3,
    "news_publication": 2,
    "research_blog": 1,
}


def normalize_url(url: str) -> str:
    """Strip tracking query params (utm_*, ref, etc.) and trailing slashes."""
    if not url:
        return ""
    parts = urlsplit(url.strip())
    clean_query = [
        (k, v)
        for k, v in parse_qsl(parts.query)
        if not k.lower().startswith("utm_") and k.lower() not in ("ref", "source", "fbclid", "gclid")
    ]
    return urlunsplit(
        (
            parts.scheme.lower(),
            parts.netloc.lower().removeprefix("www."),
            parts.path.rstrip("/"),
            urlencode(clean_query),
            "",
        )
    )


def _tokenize_title(title: str) -> set[str]:
    words = re.findall(r"[a-z0-9]{3,}", (title or "").lower())
    return {w for w in words if w not in STOPWORDS}


def _jaccard(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    inter = len(a & b)
    union = len(a | b)
    return inter / union if union else 0.0


def _merge_two(existing: dict[str, Any], incoming: dict[str, Any]) -> dict[str, Any]:
    """Merge corroborating report metadata into existing historical record."""
    merged = dict(existing)

    existing_urls = {normalize_url(u) for u in merged.get("original_article_urls", [])}
    inc_primary = incoming.get("primary_source") or {}
    inc_url = (inc_primary.get("url") or "").strip()
    inc_norm = normalize_url(inc_url)

    # Promote higher-authority source (e.g., CISA/FBI advisory over news blog) to primary_source
    cur_primary = merged.get("primary_source") or {}
    cur_rank = SOURCE_PRIORITY.get(cur_primary.get("source_type", "news_publication"), 1)
    inc_rank = SOURCE_PRIORITY.get(inc_primary.get("source_type", "news_publication"), 1)

    corroborating = list(merged.get("corroborating_sources", []))
    if inc_url and inc_norm not in existing_urls:
        if inc_rank > cur_rank:
            corroborating.append(cur_primary)
            merged["primary_source"] = inc_primary
        else:
            corroborating.append(inc_primary)
        merged["corroborating_sources"] = corroborating
        merged["original_article_urls"] = list(merged.get("original_article_urls", [])) + [inc_url]

    pubs = list(merged.get("source_publication_names", []))
    if inc_primary.get("publisher") and inc_primary["publisher"] not in pubs:
        pubs.append(inc_primary["publisher"])
    merged["source_publication_names"] = pubs

    # Enrich previously unknown fields without overwriting verified values
    if merged.get("company_name") == "Undisclosed Organisation" and incoming.get("company_name") != "Undisclosed Organisation":
        merged["company_name"] = incoming["company_name"]
    if not merged.get("country") and incoming.get("country"):
        merged["country"] = incoming["country"]
        merged["country_code"] = incoming["country_code"]
    if merged.get("industry") == "Other" and incoming.get("industry") not in (None, "Other"):
        merged["industry"] = incoming["industry"]
    if merged.get("financial_loss_usd") is None and incoming.get("financial_loss_usd") is not None:
        for field in (
            "financial_loss",
            "financial_currency",
            "financial_loss_usd",
            "financial_loss_classification",
            "exchange_rate_date",
        ):
            merged[field] = incoming.get(field)

    # Upgrade AI status if new authoritative source confirms it
    status_rank = {"Unverified": 0, "Suspected": 1, "Reported": 2, "Confirmed": 3}
    if status_rank.get(incoming.get("ai_involvement_status", ""), 0) > status_rank.get(
        merged.get("ai_involvement_status", ""), 0
    ):
        merged["ai_involvement_status"] = incoming["ai_involvement_status"]

    return merged


def merge_incidents(
    existing_records: list[dict[str, Any]],
    incoming_records: list[dict[str, Any]],
    similarity_threshold: float = 0.58,
) -> tuple[list[dict[str, Any]], int, int]:
    """
    Merge incoming records into existing records while keeping historical records.

    Returns (merged_list, new_count, duplicates_merged_count).
    """
    merged_list = [dict(r) for r in existing_records]
    new_count = 0
    dup_count = 0

    for inc in incoming_records:
        inc_urls = {normalize_url(u) for u in inc.get("original_article_urls", []) if u}
        inc_headline = (inc.get("primary_source") or {}).get("headline", "")
        inc_tokens = _tokenize_title(inc_headline)
        inc_company = (inc.get("company_name") or "").lower()
        inc_date = (inc.get("incident_date") or "")[:10]

        match_idx: int | None = None
        for idx, ex in enumerate(merged_list):
            ex_urls = {normalize_url(u) for u in ex.get("original_article_urls", []) if u}
            if inc_urls and ex_urls and (inc_urls & ex_urls):
                match_idx = idx
                break

            ex_headline = (ex.get("primary_source") or {}).get("headline", "")
            sim = _jaccard(inc_tokens, _tokenize_title(ex_headline))
            if sim >= similarity_threshold:
                match_idx = idx
                break

            ex_company = (ex.get("company_name") or "").lower()
            ex_date = (ex.get("incident_date") or "")[:10]
            if (
                inc_company
                and inc_company != "undisclosed organisation"
                and inc_company == ex_company
                and (
                    inc.get("attack_type") == ex.get("attack_type")
                    or inc.get("attack_category") == ex.get("attack_category")
                )
                and inc_date
                and ex_date
                and inc_date[:7] == ex_date[:7]
            ):
                match_idx = idx
                break

        if match_idx is not None:
            merged_list[match_idx] = _merge_two(merged_list[match_idx], inc)
            dup_count += 1
        else:
            merged_list.append(inc)
            new_count += 1

    # Sort newest publication date first
    merged_list.sort(key=lambda r: r.get("publication_date") or "", reverse=True)
    return merged_list, new_count, dup_count
