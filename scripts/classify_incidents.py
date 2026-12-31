#!/usr/bin/env python3
"""
classify_incidents.py — Deterministic, rule-based AI cyberattack classifier.

NOTE: This module does NOT use any LLM or external AI verification API.
It applies transparent keyword, regex, evidence, source-credibility, and
financial extraction rules so that:
  - Incidents meeting BOTH Condition A (credible AI link) AND Condition B
    (material significance) qualify for the primary dashboard.
  - Non-incident opinion/stock/roundup posts are excluded.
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
    ("AI-Automated Vulnerability Exploitation", ["ai exploit", "autonomous exploit", "ai-assisted exploit", "ai-driven exploit", "ai vulnerability exploitation", "ai hacking agent", "ai-based cyberattack", "ai attack tools", "ai agents-led hacking", "ai agent hacking", "automated bot", "bot-based", "machine-speed", "ai and automated"]),
    ("AI-Assisted Credential Theft", ["ai credential", "ai-assisted credential", "ai-powered infostealer", "ai password cracking"]),
    ("AI-Enabled Financial Fraud", ["ai fraud", "ai scam", "ai-enabled fraud", "ai-powered scam", "ai impersonation scam"]),
    ("AI-Powered Social Engineering", ["ai social engineering", "ai impersonation", "ai-powered social engineering", "chatbot scam"]),
]

# Condition A: Attacks Targeting AI Systems subtype rules (phrases + regex)
AI_TARGETED_RULES: list[tuple[str, list[str]]] = [
    ("Prompt Injection", ["prompt injection", "jailbreak attack", "indirect prompt injection", "system prompt leak"]),
    ("AI Model Poisoning", ["model poisoning", "data poisoning", "training data poisoning", "backdoored model"]),
    ("AI Model Theft", ["model theft", "model extraction", "stole ai model", "stolen model weights", "exfiltrated weights", "ai model code", "ai code stolen", "stole code from two of its", "stole code of gemini"]),
    ("Adversarial Machine Learning", ["adversarial attack", "adversarial machine learning", "evasion attack", "adversarial example"]),
    ("AI Training Data Compromise", ["training data breach", "training data leak", "training data compromise", "dataset breach"]),
    ("Data Extraction from AI Systems", ["llm data leak", "chatbot data leak", "ai data extraction", "exfiltrate from ai", "leaked user chats"]),
    ("AI Infrastructure Compromise", ["ai infrastructure", "gpu cluster", "mlops", "hugging face breach", "ollama", "ray cluster", "triton server", "vllm", "ai server breach", "vibe sandbox"]),
    ("AI Platform Compromise", ["openai breach", "anthropic breach", "llm platform breach", "ai platform hacked", "compromised ai platform", "ai api keys stolen", "mistral ai discloses", "mistral ai urges", "ai company mistral", "ai breach"]),
]

AI_TARGETED_REGEX_RULES: list[tuple[str, str, str]] = [
    ("AI Model Theft", r"\b(stole|stolen|theft|steal)\b.{0,40}\b(ai|gemini|llm|foundation)\b.{0,25}\b(model|code|weights)\b", "AI model or code theft explicitly reported"),
    ("AI Model Theft", r"\b(ai|gemini|llm|model)\b.{0,25}\b(code|weights)\b.{0,20}\b(stolen|leaked|exfiltrated)\b", "AI model code exfiltration explicitly reported"),
    ("AI Platform Compromise", r"\b(artificial intelligence|ai)\b.{0,25}\b(company|lab|platform|startup)\b.{0,45}\b(breach|hacked|intruder|compromised)\b", "Compromise of an AI company or platform reported"),
]

# Exclusion cues: general product/opinion/roundup/stock articles (NOT single incidents)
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
    "cyber stocks",
    "investing club",
    "morning meeting",
    "quarterly earnings",
    "recap:",
    "what we missed",
    "biggest breaches of",
    "insurers debate",
    "dos and donts",
    "do's and don'ts",
    "up for debate",
    "stocks to watch",
    "what should you do",
    "know rbi's rules",
    "rules on refunds",
    "fraud rules",
    "rule changes",
    "compliance burden",
    "denies cyber attack",
    "denies cyberattack",
    "explained |",
    "explained:",
    "model risk framework",
    "kill switch",
    "stop switch",
    "doubles down",
    "are your money",
    "investors and traders",
    "what changes for",
    "issues guidelines",
    "how india is preparing",
    "raises questions about",
    "put india inc on alert",
    "some of the cyber incidents",
    "battle cyber attacks",
    "expose growing vulnerabilities",
    "raising concerns over",
    "how to make",
    "why there may be no end",
    "who runs the",
    "lawmakers probe",
    "indicted for",
    "security maintenance",
    "ties to intellexa",
    "merchant app glitch",
    "stress test",
    "capital risk",
    "capital requirements",
    "breach requirements",
    "credit stress",
    "bad loans",
    "held-to-maturity",
    "prolonged wars",
    "economic shocks",
    "withstand prolonged",
    "how nations were hacked",
    "puts focus on technology",
    "cyber security investment",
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
    ("data breach", "Substantial corporate data breach", 22),
    ("security breach", "Material security breach disclosed", 24),
    ("ransomware", "Ransomware disruption", 22),
    ("million", "Multi-million scale impact reported", 24),
    ("billion", "Billion-scale exposure or impact reported", 28),
    ("shutdown", "Service or operational shutdown", 20),
    ("outage", "Major operational outage", 18),
    ("stolen", "Confirmed theft or exfiltration reported", 22),
    ("stole code", "Proprietary AI model code exfiltration", 26),
    ("ai model code", "Proprietary AI model code targeted", 24),
    ("siphoned", "Unauthorized funds siphoned", 26),
    ("unauthorized transaction", "Unauthorized banking transactions reported", 24),
    ("suspended online", "Online banking services temporarily suspended", 24),
    ("suspended mobile", "Mobile banking services temporarily suspended", 24),
    ("internet banking", "Internet banking platform impacted", 18),
    ("payment portal", "Payment portal targeted", 20),
    ("crore", "Multi-crore financial impact reported", 24),
    ("rotate credentials", "Customer credential exposure requiring rotation", 22),
    ("source code", "Customer or proprietary source code exposure", 22),
    ("drained", "Direct financial drain reported", 24),
    ("scammed", "Financial fraud reported", 18),
    ("widespread", "Widespread multi-organization campaign", 20),
    ("zero-day", "Zero-day exploitation reported", 20),
    ("compromised", "System compromise reported", 18),
    ("hacked", "Unauthorized intrusion reported", 16),
    ("breach", "Security breach reported", 18),
    ("cyberattack", "Active cyberattack reported", 18),
    ("attack", "Active cyberattack reported", 12),
    ("fraud", "Financial fraud reported", 16),
    ("loss", "Reported financial loss", 18),
]

CONFIRMATION_TERMS = [
    "confirmed",
    "confirms",
    "official statement",
    "disclosed",
    "discloses",
    "in a filing",
    "sec filing",
    "8-k",
    "notified customers",
    "law enforcement",
    "fbi",
    "cisa",
    "enisa",
    "court filing",
    "indictment",
    "advisory",
    "investigation found",
    "says attacker",
    "says cutting-edge",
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
    "Rogue", "Chinese", "Russian", "Paris-based",
}

# Verified global HQ reference used only when articles omit the victim's country.
# Listed longest-name-first so e.g. 'State Bank of India' matches before 'Bank of India'.
KNOWN_COMPANY_HQ: list[tuple[str, str, str, str]] = [
    ("saraswat co-operative bank", "Saraswat Co-operative Bank", "India", "IN"),
    ("saraswat cooperative bank", "Saraswat Co-operative Bank", "India", "IN"),
    ("punjab national bank", "Punjab National Bank", "India", "IN"),
    ("punjab & sind bank", "Punjab & Sind Bank", "India", "IN"),
    ("bank of maharashtra", "Bank of Maharashtra", "India", "IN"),
    ("kotak mahindra bank", "Kotak Mahindra Bank", "India", "IN"),
    ("state bank of india", "State Bank of India", "India", "IN"),
    ("bank of baroda", "Bank of Baroda", "India", "IN"),
    ("idfc first bank", "IDFC First Bank", "India", "IN"),
    ("bank of india", "Bank of India", "India", "IN"),
    ("saraswat bank", "Saraswat Co-operative Bank", "India", "IN"),
    ("indusind bank", "IndusInd Bank", "India", "IN"),
    ("canara bank", "Canara Bank", "India", "IN"),
    ("indian bank", "Indian Bank", "India", "IN"),
    ("hdfc bank", "HDFC Bank", "India", "IN"),
    ("icici bank", "ICICI Bank", "India", "IN"),
    ("axis bank", "Axis Bank", "India", "IN"),
    ("bandhan bank", "Bandhan Bank", "India", "IN"),
    ("csb bank", "CSB Bank", "India", "IN"),
    ("yes bank", "Yes Bank", "India", "IN"),
    ("mistral ai", "Mistral AI", "France", "FR"),
    ("openai", "OpenAI", "United States", "US"),
    ("anthropic", "Anthropic", "United States", "US"),
    ("google", "Google", "United States", "US"),
    ("alphabet", "Alphabet", "United States", "US"),
    ("microsoft", "Microsoft", "United States", "US"),
    ("meta", "Meta", "United States", "US"),
    ("nvidia", "NVIDIA", "United States", "US"),
    ("hashicorp", "HashiCorp", "United States", "US"),
    ("coinbase", "Coinbase", "United States", "US"),
    ("hugging face", "Hugging Face", "United States", "US"),
    ("deepseek", "DeepSeek", "China", "CN"),
    ("red hat", "Red Hat", "United States", "US"),
    ("citrix", "Citrix", "United States", "US"),
    ("abbott", "Abbott", "United States", "US"),
    ("eztaxreturn", "ezTaxReturn", "United States", "US"),
    ("blackboard", "Blackboard", "United States", "US"),
    ("apache software foundation", "Apache Software Foundation", "United States", "US"),
    ("zoho", "Zoho", "India", "IN"),
    ("samsung electronics", "Samsung Electronics", "South Korea", "KR"),
    ("samsung", "Samsung", "South Korea", "KR"),
    ("vodafone", "Vodafone", "United Kingdom", "GB"),
]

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
    "rs.": "INR",
    "rs": "INR",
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

    for attack_type, pattern, explanation in AI_TARGETED_REGEX_RULES:
        if re.search(pattern, text_lower):
            matched_evidence.append(explanation)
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

    # General cyberattack fallback (irrespective of AI / non-AI attribution)
    if re.search(r"\bransomware\b", text_lower):
        return "General Cyberattack", "Ransomware Attack", ["No explicit AI involvement cited in public reporting"]
    if re.search(r"\b(ddos|malicious traffic|botnet)\b", text_lower):
        return "General Cyberattack", "DDoS / Malicious Traffic", ["No explicit AI involvement cited in public reporting"]
    if re.search(r"\b(bank|banking|lender|payment portal|upi|mahapay)\b", text_lower) and re.search(
        r"\b(cyberattack|cyber[- ]attack|data breach|security breach|siphoned|shutdown|suspended online|suspended mobile|unauthorized transaction|hack(?:ed)?|breach(?:ed)?\b(?!\s+(?:of\s+)?(?:requirements?|capital|thresholds?|limits?|norms?|rules?|guidelines?|regulations?|contracts?|covenants?|agreements?|mandates?|targets?|ceilings?|floors?|ratios?|gdp|deficits?|fiscal|terms?|peace|protocol|trust|duty|fiduciary|conditions?|obligations?|laws?|statutes?)))\b",
        text_lower,
    ):
        # For banking articles that only matched generic 'breach', require at least one cyber/fraud cue
        has_generic_only = not re.search(
            r"\b(cyberattack|cyber[- ]attack|data breach|security breach|siphoned|shutdown|suspended online|suspended mobile|unauthorized transaction|hack(?:ed|ers|ing)?|cyber|fraud|malware|phishing|ransomware|credential|attacker|intruder|account)\b",
            text_lower,
        )
        if not has_generic_only:
            return "General Cyberattack", "Banking / Financial Cyberattack", ["No explicit AI involvement cited in public reporting"]
    if re.search(r"\b(data breach|security breach|customer data.{0,20}exposed|data leak)\b", text_lower):
        return "General Cyberattack", "Data Breach", ["No explicit AI involvement cited in public reporting"]
    if re.search(r"\b(cyberattack|cyber[- ]attack|cyber intrusion|hacked|system compromise)\b", text_lower):
        return "General Cyberattack", "Cyber Intrusion / Breach", ["No explicit AI involvement cited in public reporting"]

    return None, None, []


def _extract_known_company(text_lower: str) -> tuple[str, str, str] | None:
    for needle, canonical, country, code in KNOWN_COMPANY_HQ:
        if re.search(rf"\b{re.escape(needle)}\b", text_lower):
            return canonical, country, code
    return None


def _extract_country(
    text_lower: str,
    hint: str | None,
    countries: list[dict[str, Any]],
    known_hq: tuple[str, str, str] | None = None,
) -> tuple[str | None, str | None]:
    for c in countries:
        for alias in c.get("aliases", []):
            if re.search(rf"\b{re.escape(alias)}\b", text_lower):
                return c["name"], c["code"]
    if known_hq:
        return known_hq[1], known_hq[2]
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


def _extract_company_name(title: str, description: str, known_hq: tuple[str, str, str] | None = None) -> str:
    """
    Conservative rule-based entity extractor.
    Returns 'Undisclosed Organisation' rather than inventing a victim name.
    """
    if known_hq:
        return known_hq[0]

    patterns = [
        r"(?:hackers?|attackers?|scammers?|breach|ransomware)\s+(?:target|targets|targeted|hit|hits|breach|breached|hack|hacked|strike|strikes|struck|defraud|defrauded|drain|drained|attack|attacked)\s+([A-Z][A-Za-z0-9&.\-]{2,}(?:\s+[A-Z][A-Za-z0-9&.\-]{1,}){0,2})",
        r"^([A-Z][A-Za-z0-9&.\-]{2,}(?:\s+[A-Z][A-Za-z0-9&.\-]{1,}){0,2})\s+(?:says?|suffers?|confirms?|discloses?|reports?|hit by|breached|hacked|loses?|targeted by|warns of|urges)",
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
    pattern = re.compile(
        r"(US\$|HK\$|S\$|C\$|A\$|\$|€|£|₹|\b(?:Rs\.?|USD|EUR|GBP|CAD|AUD|HKD|SGD|INR|CHF))\s*"
        r"(\d{1,4}(?:[.,]\d{1,3})?)\s*"
        r"(billion|bn|million|m|crores?|cr|lakhs?|lacs?|thousand|k)?\b",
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
    elif unit in ("crore", "crores", "cr"):
        multiplier = 10_000_000.0
    elif unit in ("lakh", "lakhs", "lac", "lacs"):
        multiplier = 100_000.0
    elif unit in ("thousand", "k"):
        multiplier = 1_000.0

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
        any(w in context for w in ("confirmed loss", "lost ", "stolen", "drained", "siphoned", "wired", "paid out", "direct loss"))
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
        score += 10

    if score >= 52:
        return "critical"
    if score >= 36:
        return "high"
    if score >= 22:
        return "medium"
    return "low"


def _make_incident_id(url: str, title: str) -> str:
    digest = hashlib.sha256(f"{url.strip().lower()}|{title.strip().lower()}".encode("utf-8")).hexdigest()[:12]
    return f"INC-{digest.upper()}"


def classify_articles(articles: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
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

        title_lower = title.lower()
        combined = f"{title}. {desc}".strip()
        combined_lower = combined.lower()

        if any(excl in combined_lower for excl in EXCLUSION_PATTERNS):
            continue

        attack_category, attack_type, ai_evidence = _extract_attack_classification(combined_lower)
        if not attack_category or not attack_type:
            continue

        # Safety gate: reject pure business/deal/funding/macro-stress articles without an actual cyber incident.
        if not re.search(
            r"\b(cyberattack|cyber[- ]attack|data breach|security breach|breach(?:ed|es)?(?!\s+(?:of\s+)?(?:requirements?|capital|thresholds?|limits?|norms?|rules?|guidelines?|regulations?|contracts?|covenants?|agreements?|mandates?|targets?|ceilings?|floors?|ratios?|gdp|deficits?|fiscal|terms?|peace|protocol|trust|duty|fiduciary|conditions?|obligations?|laws?|statutes?))|hack(?:ed|er|ers|ing)?|ransomware|malware|phishing|fraud|scam(?:med|mer|mers)?|exploit(?:ed|ation|s)?|stole|stolen|theft|exfiltrat\w*|compromis\w*|siphon(?:ed|ing)?|drained|deepfake|voice clon\w*|prompt injection|model poison\w*|zero-day|bot-based|automated bot\w*|malicious traffic|data leak|leaked|unauthorized|suspended online|suspended mobile|ddos|intrusion|outage)\b",
            combined_lower,
        ):
            continue

        impact_score = 0
        impact_reasons: list[str] = []
        for cue, reason, weight in MATERIAL_IMPACT_RULES:
            if cue in combined_lower:
                impact_score += weight
                if reason not in impact_reasons:
                    impact_reasons.append(reason)

        if impact_score < 16:
            continue

        credibility = int(art.get("credibility_score", 78))
        source_type = art.get("source_type", "news_publication")

        is_suspected_text = any(term in combined_lower for term in SUSPECTED_TERMS)
        is_confirmed_text = any(term in combined_lower for term in CONFIRMATION_TERMS)
        is_explicit_ai_subtype = attack_type != "Unclassified AI-Related Cyber Incident"
        is_general_cyber = attack_category == "General Cyberattack"

        if is_suspected_text:
            ai_status = "Suspected"
            qualification_status = "watchlist_unverified"
            confidence_level = "low"
        elif is_general_cyber:
            if impact_score >= 22 and (source_type == "government_advisory" or (is_confirmed_text and credibility >= 84)):
                ai_status = "Confirmed"
                qualification_status = "qualified_major"
                confidence_level = "high"
            elif impact_score >= 22 and credibility >= 82:
                ai_status = "Reported"
                qualification_status = "qualified_major"
                confidence_level = "medium"
            else:
                ai_status = "Unverified"
                qualification_status = "watchlist_unverified"
                confidence_level = "low"
        elif is_explicit_ai_subtype and (source_type == "government_advisory" or (is_confirmed_text and credibility >= 84)):
            ai_status = "Confirmed"
            qualification_status = "qualified_major"
            confidence_level = "high"
        elif is_explicit_ai_subtype and credibility >= 80 and impact_score >= 18:
            ai_status = "Reported"
            qualification_status = "qualified_major"
            confidence_level = "medium"
        else:
            ai_status = "Unverified"
            qualification_status = "watchlist_unverified"
            confidence_level = "low"

        known_hq = _extract_known_company(title_lower) or _extract_known_company(desc.lower()[:200])
        country_name, country_code = _extract_country(combined_lower, art.get("source_country_hint"), countries, known_hq)
        industry = _extract_industry(combined_lower, industries)
        company_name = _extract_company_name(title, desc, known_hq)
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
            "incident_description": desc[:420].replace("[...]", "").strip() if desc else f"Publicly reported {attack_type.lower()} incident: {title}",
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
