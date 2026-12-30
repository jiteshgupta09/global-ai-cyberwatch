# Global AI CyberWatch

*Tracking the Global Impact of AI-Driven Cyber Threats.*

Global AI CyberWatch is an open-architecture, zero-database, zero-API-key cyber threat intelligence platform that monitors **major AI-related cyberattacks**, affected organizations, industry exposure, and publicly reported financial losses.

## Architecture (Free-Tier First)

1. **Discovery**: Keyless **GDELT DOC 2.0 API** + verified public RSS feeds configured in `/data/sources.json`.
2. **Automation**: Scheduled **GitHub Actions** workflow (`/.github/workflows/news-ingestion.yml`) running every 15 minutes.
3. **Processing**: Deterministic Python pipeline in `/scripts/` (classify, extract, deduplicate, validate).
4. **Storage**: Static JSON files committed to `/data/` only when dataset contents change.
5. **Hosting**: **Cloudflare Pages** deploying the React + TypeScript + Vite frontend (`npm run build` -> `dist`).

No Supabase, no Firebase, no external database, no Express/Node server, and no mandatory API keys.

## Repository Structure

```text
/data
  incidents.json       # Verified major AI incidents + isolated suspected watchlist
  sources.json         # Central GDELT query & RSS feed configuration
  countries.json       # ISO victim-country centroid reference
  industries.json      # Canonical 13 industry definitions & rules
  metadata.json        # Pipeline run timestamps, source health, FX rates

/scripts
  requirements.txt     # Minimal Python dependencies (stdlib fallbacks included)
  fetch_gdelt.py       # Keyless GDELT DOC 2.0 API client
  fetch_rss.py         # Fault-tolerant RSS/Atom feed reader
  classify_incidents.py# Rule-based AI-cyberattack classifier & extractor
  deduplicate.py       # URL & title-similarity incident merger
  validate_data.py     # Schema & historical retention integrity checker
  update_dataset.py    # End-to-end pipeline orchestrator (--test / --dry-run)

/.github/workflows
  news-ingestion.yml   # 15-minute scheduled + manual GitHub Actions workflow
```

## Quick Local Commands

### Run Frontend
```bash
npm install
npm run dev
```

### Build for Cloudflare Pages
- Build command: `npm run build`
- Build output directory: `dist`

### Test the Python Data Pipeline Independently
```bash
python3 -m pip install -r scripts/requirements.txt
python3 scripts/fetch_gdelt.py --test
python3 scripts/fetch_rss.py --test
python3 scripts/update_dataset.py --test --dry-run
```
