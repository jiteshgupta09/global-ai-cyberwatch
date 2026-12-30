#!/usr/bin/env python3
"""
classify_incidents.py — Deterministic, rule-based AI cyberattack classifier.

NOTE: This module does NOT use any LLM or external AI verification API.
It applies transparent keyword, evidence, source-credibility, and financial
extraction rules so that:
  - Only incidents meeting BOTH Condition A (credible AI link) AND Condition B
    (material significance) qualify for the primary dashboard.
  - Uncertain reports are placed into the isolated 'watchlist' rather than
    inflating headline KPIs.
  - Unknown fields stay null (or "Undisclosed Organisation" for victim names).
"""

from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
COUNTRIES_FILE = REPO_ROOT / "data" / "countries.json"
INDUSTRIES_FILE = REPO_ROOT / "data" / "industries.json"
METADATA_FILE = REPO_ROOT / "data" / "metadata.json"

# Condition A: AI-Enabled Attack subtype rules
AI_ENABLED_RULES: list[tuple[str, list[str]]] = [
    ("Deepfake Voice & Video Fraud", ["deepfake", "voice cloning", "voice clone", "cloned voice", "synthetic video", "ai-generated video", "ai video call", "audio deepfake"]),
    ("AI-Assisted Business Email Compromise", ["ai business email compromise", "ai-assisted bec", "ai-powered bec", "ai bec", "llm business email"]),
    ("AI-Generated Phishing", ["ai-generated phishing", "ai phishing", "chatgpt phishing", "wormgpt", "fraudgpt", "ai-powered phishing", "ai-written phishing", "llm phishing"]),
    ("AI-Assisted Ransomware", ["ai ransomware", "ai-assisted ransomware", "ai-powered ransomware", "ai-driven ransomware"]),
    ("AI-Assisted Malware", ["ai-generated malware", "ai malware", "ai-assisted malware", "polymorphic ai", "llm malware", "ai-written malware"]),
    ("AI-Automated Vulnerability Exploitation", ["ai exploit", "autonomous exploit", "ai-assisted exploit", "ai-driven exploit", "ai vulnerability exploitation", "ai hacking agent"]),
    ("AI-Assisted Credential Theft", ["ai credential", "ai-assisted credential", "ai-powered infostealer", "ai password cracking"]),
    ("AI-Enabled Financial Fraud", ["ai fraud", "ai scam", "ai-enabled fraud", "ai-powered scam", "ai impersonation scam"]),
    ("AI-Powered Social Engineering", ["ai social engineering", "ai impersonation", "ai-powered social engineering", "chatbot scam"]),
]

# Condition A: Attacks Targeting AI Systems subtype rules
AI_TARGETED_RULES: list[tuple[str, list[str]]] = [
    ("Prompt Injection", ["prompt injection", "jailbreak attack", "indirect prompt injection", "system prompt leak"]),
    ("AI Model Poisoning", ["model poisoning", "data poisoning", "training data poisoning", "backdoored model"]),
    ("AI Model Theft", ["model theft", "model extraction", "stole ai model", "stolen model weights", "exfiltrated weights"]),
    ("Adversarial Machine Learning", ["adversarial attack", "adversarial machine learning", "evasion attack", "adversarial example"]),
    ("AI Training Data Compromise", ["training data breach", "training data leak", "training data compromise", "dataset breach"]),
    ("Data Extraction from AI Systems", ["llm data leak", "chatbot data leak", "ai data extraction", "exfiltrate from ai", "leaked user chats"]),
    ("AI Infrastructure Compromise", ["ai infrastructure", "gpu cluster", "mlops", "hugging face breach", "ollama", "ray cluster", "triton server", "vllm", "ai server breach"]),
    ("AI Platform Compromise", ["openai breach", "anthropic breach", "llm platform breach", "ai platform hacked", "compromised ai platform", "ai api keys stolen"]),
]

# Exclusion cues: general product/opinion articles that are NOT cyberattack incidents
EXCLUSION_PATTERNS: list[str] = [
    "how to protect",
    "best practices",
    "webinar",
    "podcast",
    "market size",
    "forecast",
    "raises $",
    "funding round",
    "series a",
    "series b",
    "launches new",
    "product review",
    "opinion:",
    "editorial:",
    "guide to",
    "whitepaper",
    "hiring",
    "stock price",
    "quarterly earnings",
]

# Condition B: Material significance cues
MATERIAL_IMPACT_RULES: list[tuple[str, str, int]] = [
    ("critical infrastructure", "Critical infrastructure disruption", 30),
    ("power grid", "Critical energy infrastructure impact", 30),
    ("hospital", "Healthcare operational impact", 25),
    ("government", "Government / public-sector impact", 25),
    ("ministry", "Government / public-sector impact", 25),
    ("federal", "Federal agency impact", 25),
    ("central bank", "Major financial institution impact", 30),
    ("bank", "Financial institution compromise", 22),
    ("data breach", "Substantial corporate data breach", 20),
    ("ransomware", "Ransomware disruption", 22),
    ("million", "Multi-million scale impact reported", 24),
    ("billion", "Billion-scale exposure or impact reported", 28),
    ("shutdown", "Service or operational shutdown", 20),
    ("outage", "Major operational outage", 18),
    ("stolen", "Confirmed theft or exfiltration reported", 18),
    ("drained", "Direct financial drain reported", 24),
    ("scammed", "Financial fraud reported", 18),
    ("widespread", "Widespread multi-organization campaign", 20),
    ("zero-day", "Zero-day exploitation reported", 20),
    ("compromised", "System compromise reported", 16),
    ("hacked", "Unauthorized intrusion reported", 15),
    ("breach", "Security breach reported", 16),
    ("attack", "Active cyberattack reported", 12),
    ("fraud", "Financial fraud reported", 16),
    ("loss", "Reported financial loss", 18),
]

CONFIRMATION_TERMS = [
    "confirmed",
    "official statement",
    "disclosed",
    "sec filing",
    "8-k",
    "law enforcement",
    "fbi",
    "cisa",
    "enisa",
    "court filing",
    "indictment",
    "advisory",
    "investigation found",
]

SUSPECTED_TERMS = [
    "suspected",
    "allegedly",
    "reportedly may",
    "believed to",
    "could be",
    "might be",
    "possible ai",
    "unconfirmed",
    "rumored",
]

GENERIC_NON_COMPANIES = {
    "AI", "LLM", "CISA", "FBI", "ENISA", "US", "UK", "EU", "UN", "NASA",
    "How", "Why", "What", "New", "Major", "Global", "Breaking", "Report",
    "Hackers", "Attackers", "Researchers", "Experts", "Analysts", "Police",
    "Officials", "Scammers", "Threat", "Cyber", "Ransomware", "Deepfake",
    "Phishing", "Malware", "Security", "Alert", "Warning", "Exclusive",
}

CURRENCY_SYMBOLS = {
    "$": "USD",
    "us$": "USD",
    "usd": "USD",
    "€": "EUR",
    "eur": "EUR",
    "£": "GBP",
    "gbp": "GBP",
    "c$": "CAD",
    "cad": "CAD",
    "a$": "AUD",
    "aud": "AUD",
    "hk$": "HKD",
    "hkd": "HKD",
    "s$": "SGD",
    "sgd": "SGD",
    "₹": "INR",
    "inr": "INR",
    "¥": "JPY",
    "jpy": "JPY",
    "chf": "CHF",
}


def load_reference_data() -> tuple[list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    countries = json.loads(COUNTRIES_FILE.read_text(encoding="utf-8")).get("countries", [])
    industries = json.loads(INDUSTRIES_FILE.read_text(encoding="utf-8")).get("industries", [])
    meta = json.loads(METADATA_FILE.read_text(encoding="utf-8"))
    return countries, industries, meta


def _extract_attack_classification(text_lower: str) -> tuple[str | None, str | None, list[str]]:
    matched_evidence: list[str] = []

    for attack_type, keywords in AI_TARGETED_RULES:
        for kw in keywords:
            if kw in text_lower:
                matched_evidence.append(f"Matched '{kw}' (AI system targeted)")
                return "Attack Targeting AI System", attack_type, matched_evidence

    for attack_type, keywords in AI_ENABLED_RULES:
        for kw in keywords:
            if kw in text_lower:
                matched_evidence.append(f"Matched '{kw}' (AI-enabled attack technique)")
                return "AI-Enabled Attack", attack_type, matched_evidence

    # Secondary check: explicit AI mention combined with cyber incident verb
    has_ai = bool(re.search(r"\b(ai|artificial intelligence|llm|gpt|generative ai|deepfake)\b", text_lower))
    has_cyber = bool(re.search(r"\b(ransomware|cyberattack|cyber attack|phishing|data breach|breach|malware|exploit|heist|bec)\b", text_lower))
    if has_ai and has_cyber:
        matched_evidence.append("Article mentions AI alongside cyberattack terminology; requires manual confirmation")
        return "AI-Enabled Attack", "Unclassified AI-Related Cyber Incident", matched_evidence

    return None, None, []


def _extract_country(text_lower: str, hint: str | None, countries: list[dict[str, Any]]) -> tuple[str | None, str | None]:
    for c in countries:
        for alias in c.get("aliases", []):
            if re.search(rf"\b{re.escape(alias)}\b", text_lower):
                return c["name"], c["code"]
    if hint:
        hint_lower = hint.strip().lower()
        for c in countries:
            if c["name"].lower() == hint_lower or hint_lower in [a.lower() for a in c.get("aliases", [])]:
                return c["name"], c["code"]
    return None, None


def _extract_industry(text_lower: str, industries: list[dict[str, Any]]) -> str:
    best_name = "Other"
    best_hits = 0
    for ind in industries:
        hits = sum(1 for kw in ind.get("keywords", []) if re.search(rf"\b{re.escape(kw)}\b", text_lower))
        if hits > best_hits:
            best_hits = hits
            best_name = ind["name"]
    return best_name


def _extract_company_name(title: str, description: str) -> str:
    """
    Conservative rule-based entity extractor.
    Returns 'Undisclosed Organisation' rather than inventing a victim name.
    """
    patterns = [
        r"(?:hackers?|attackers?|scammers?|breach|ransomware)\s+(?:target|targets|targeted|hit|hits|breach|breached|hack|hacked|strike|strikes|struck|defraud|defrauded|drain|drained|attack|attacked)\s+([A-Z][A-Za-z0-9&.\-]{2,}(?:\s+[A-Z][A-Za-z0-9&.\-]{1,}){0,2})",
        r"^([A-Z][A-Za-z0-9&.\-]{2,}(?:\s+[A-Z][A-Za-z0-9&.\-]{1,}){0,2})\s+(?:suffers?|confirms?|discloses?|reports?|hit by|breached|hacked|loses?|targeted by|warns of)",
    ]
    for source_text in (title, description):
        if not source_text:
            continue
        for pat in patterns:
            m = re.search(pat, source_text)
            if not m:
                continue
            candidate = m.group(1).strip(" .,:;-'\"")
            first_word = candidate.split()[0]
            if first_word in GENERIC_NON_COMPANIES:
                continue
            if len(candidate) < 3 or len(candidate) > 55:
                continue
            return candidate
    return "Undisclosed Organisation"


def _extract_financial(
    text: str,
    fx_rates: dict[str, float],
    fx_date: str,
) -> dict[str, Any]:
    """
    Extract monetary figures with strict 5-way classification.
    Never combines ransom demands or potential exposure with actual losses.
    """
    pattern = re.compile(
        r"(US\$|HK\$|S\$|C\$|A\$|\$|€|£|₹|USD|EUR|GBP|CAD|AUD|HKD|SGD|INR|CHF)\s*"
        r"(\d{1,4}(?:[.,]\d{1,3})?)\s*"
        r"(billion|bn|million|m|thousand|k)?\b",
        re.IGNORECASE,
    )
    match = pattern.search(text)
    if not match:
        return {
            "financial_loss": None,
            "financial_currency": None,
            "financial_loss_usd": None,
            "financial_loss_classification": "undisclosed",
            "exchange_rate_date": fx_date,
        }

    raw_curr = match.group(1).lower()
    currency = CURRENCY_SYMBOLS.get(raw_curr, "USD")
    raw_num = match.group(2).replace(",", "")
    try:
        value = float(raw_num)
    except ValueError:
        return {
            "financial_loss": None,
            "financial_currency": None,
            "financial_loss_usd": None,
            "financial_loss_classification": "undisclosed",
            "exchange_rate_date": fx_date,
        }

    unit = (match.group(3) or "").lower()
    multiplier = 1.0
    if unit in ("billion", "bn"):
        multiplier = 1_000_000_000.0
    elif unit in ("million", "m"):
        multiplier = 1_000_000.0
    elif unit in ("thousand", "k"):
        multiplier = 1_000.0

    # Ignore tiny incidental figures (< $50,000) unless explicitly tied to a loss unit
    amount = round(value * multiplier, 2)
    if amount < 50_000:
        return {
            "financial_loss": None,
            "financial_currency": None,
            "financial_loss_usd": None,
            "financial_loss_classification": "undisclosed",
            "exchange_rate_date": fx_date,
        }

    start = max(0, match.start() - 50)
    end = min(len(text), match.end() + 50)
    context = text[start:end].lower()

    if any(w in context for w in ("ransom", "demanded", "demand", "extortion")):
        classification = "ransom_demand"
    elif any(w in context for w in ("potential", "up to", "could cost", "at risk", "exposure", "fine up to")):
        classification = "potential_exposure"
    elif (
        any(w in context for w in ("confirmed loss", "lost ", "stolen", "drained", "wired", "paid out", "direct loss"))
        or (any(c in context for c in ("confirmed", "confirms")) and any(l in context for l in ("loss", "fraud", "theft", "heist")))
    ):
        classification = "confirmed_direct_loss"
    elif any(w in context for w in ("estimated", "estimate", "roughly", "about", "approximately", "projected")):
        classification = "estimated_loss"
    else:
        classification = "estimated_loss"

    rate = fx_rates.get(currency)
    usd_amount = round(amount * rate, 2) if rate is not None else None

    return {
        "financial_loss": amount,
        "financial_currency": currency,
        "financial_loss_usd": usd_amount,
        "financial_loss_classification": classification,
        "exchange_rate_date": fx_date,
    }


def _compute_severity(impact_score: int, financial: dict[str, Any], attack_category: str) -> str:
    loss_usd = financial.get("financial_loss_usd") or 0
    cls = financial.get("financial_loss_classification")
    score = impact_score
    if cls in ("confirmed_direct_loss", "estimated_loss"):
        if loss_usd >= 25_000_000:
            score += 35
        elif loss_usd >= 5_000_000:
            score += 22
        elif loss_usd >= 500_000:
            score += 12
    if attack_category == "Attack Targeting AI System":
        score += 8

    if score >= 55:
        return "critical"
    if score >= 38:
        return "high"
    if score >= 24:
        return "medium"
    return "low"


def _make_incident_id(url: str, title: str) -> str:
    digest = hashlib.sha256(f"{url.strip().lower()}|{title.strip().lower()}".encode("utf-8")).hexdigest()[:12]
    return f"INC-{digest.upper()}"


def classify_articles(articles: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """
    Classify raw discovered articles into:
      1. qualified_incidents (Confirmed / Reported major AI cyberattacks)
      2. watchlist_reports   (Suspected / Unverified / needs manual review)
    """
    countries, industries, meta = load_reference_data()
    fx_rates: dict[str, float] = meta.get("exchange_rates_to_usd", {"USD": 1.0})
    fx_date: str = meta.get("exchange_rate_date", datetime.now(timezone.utc).strftime("%Y-%m-%d"))
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    qualified: list[dict[str, Any]] = []
    watchlist: list[dict[str, Any]] = []

    for art in articles:
        title = (art.get("title") or "").strip()
        desc = (art.get("description") or "").strip()
        url = (art.get("url") or "").strip()
        if not title or not url:
            continue

        combined = f"{title}. {desc}".strip()
        combined_lower = combined.lower()

        # Skip obvious non-incident editorial/marketing content
        if any(excl in title.lower() for excl in EXCLUSION_PATTERNS):
            continue

        attack_category, attack_type, ai_evidence = _extract_attack_classification(combined_lower)
        if not attack_category or not attack_type:
            continue

        # Condition B: material significance
        impact_score = 0
        impact_reasons: list[str] = []
        for cue, reason, weight in MATERIAL_IMPACT_RULES:
            if cue in combined_lower:
                impact_score += weight
                if reason not in impact_reasons:
                    impact_reasons.append(reason)

        if impact_score < 16:
            # Too minor or purely commentary
            continue

        credibility = int(art.get("credibility_score", 78))
        source_type = art.get("source_type", "news_publication")

        # Determine AI involvement verification status conservatively
        is_suspected_text = any(term in combined_lower for term in SUSPECTED_TERMS)
        is_confirmed_text = any(term in combined_lower for term in CONFIRMATION_TERMS)
        is_explicit_ai_subtype = attack_type != "Unclassified AI-Related Cyber Incident"

        if is_suspected_text:
            ai_status = "Suspected"
            qualification_status = "watchlist_unverified"
            confidence_level = "low"
        elif is_explicit_ai_subtype and (source_type == "government_advisory" or (is_confirmed_text and credibility >= 85)):
            ai_status = "Confirmed"
            qualification_status = "qualified_major"
            confidence_level = "high"
        elif is_explicit_ai_subtype and credibility >= 80 and impact_score >= 22:
            ai_status = "Reported"
            qualification_status = "qualified_major"
            confidence_level = "medium"
        else:
            ai_status = "Unverified"
            qualification_status = "watchlist_unverified"
            confidence_level = "low"

        country_name, country_code = _extract_country(combined_lower, art.get("source_country_hint"), countries)
        industry = _extract_industry(combined_lower, industries)
        company_name = _extract_company_name(title, desc)
        financial = _extract_financial(combined, fx_rates, fx_date)
        severity = _compute_severity(impact_score, financial, attack_category)
        pub_date = art.get("published_at") or now_iso

        primary_source = {
            "publisher": art.get("publisher", "Unknown Publisher"),
            "headline": title,
            "published_at": pub_date,
            "url": url,
            "source_type": source_type,
            "establishes": "; ".join(impact_reasons[:2]) if impact_reasons else "Primary report discovered via public feed.",
            "is_verified_link": url.startswith("http://") or url.startswith("https://"),
            "discovery_channel": art.get("discovery_channel", "unknown"),
        }

        record = {
            "incident_id": _make_incident_id(url, title),
            "company_name": company_name,
            "company_website": None,
            "country": country_name,
            "country_code": country_code,
            "city": None,
            "attacker_location": None,
            "industry": industry,
            "attack_type": attack_type,
            "attack_category": attack_category,
            "incident_description": desc[:420] if desc else f"Publicly reported {attack_type.lower()} incident: {title}",
            "ai_involvement_status": ai_status,
            "ai_involvement_evidence": "; ".join(ai_evidence),
            "severity": severity,
            "incident_date": pub_date[:10] if pub_date else None,
            "publication_date": pub_date,
            "financial_loss": financial["financial_loss"],
            "financial_currency": financial["financial_currency"],
            "financial_loss_usd": financial["financial_loss_usd"],
            "financial_loss_classification": financial["financial_loss_classification"],
            "exchange_rate_date": financial["exchange_rate_date"],
            "operational_impact": "; ".join(impact_reasons[:3]) if impact_reasons else None,
            "incident_status": "Pending verification" if qualification_status != "qualified_major" else "Active reporting",
            "qualification_status": qualification_status,
            "confidence_level": confidence_level,
            "primary_source": primary_source,
            "corroborating_sources": [],
            "original_article_urls": [url],
            "source_publication_names": [primary_source["publisher"]],
            "last_verified_at": now_iso,
        }

        if qualification_status == "qualified_major":
            qualified.append(record)
        else:
            watchlist.append(record)

    return qualified, watchlist
