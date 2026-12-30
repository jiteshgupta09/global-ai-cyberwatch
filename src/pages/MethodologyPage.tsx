export function MethodologyPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-[#F3F6FA]">
          Methodology & Transparency
        </h2>
        <p className="mt-1 text-sm text-[#9AAABD] leading-relaxed">
          Global AI CyberWatch tracks publicly reported major AI-related cyberattacks using a
          transparent, keyless, deterministic ingestion pipeline. It does not measure every
          cyberattack occurring worldwide.
        </p>
      </div>

      <section className="bg-[#121E30] border border-[#26364B] rounded p-6 space-y-3 text-sm text-[#9AAABD] leading-relaxed">
        <h3 className="font-display text-base font-semibold text-[#F3F6FA]">
          01. Qualification Criteria (Conditions A & B)
        </h3>
        <p>An incident qualifies for the primary dashboard only when it satisfies both rules:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="text-[#F3F6FA]">Condition A (Credible AI Link):</strong> Evidence
            indicates either an <em className="text-[#F3F6FA]">AI-enabled attack</em> (e.g., deepfake
            fraud, AI-assisted phishing, ransomware, BEC, malware, automated exploitation) or an{' '}
            <em className="text-[#F3F6FA]">attack targeting AI systems</em> (e.g., prompt injection,
            model poisoning, model theft, LLM infrastructure compromise).
          </li>
          <li>
            <strong className="text-[#F3F6FA]">Condition B (Material Significance):</strong>{' '}
            Critical infrastructure disruption, government or national security impact, financial
            institution compromise, significant healthcare/industrial outage, major data breach,
            large-scale fraud, confirmed financial loss, or widespread campaign impact.
          </li>
        </ul>
        <p>
          <strong className="text-[#F3F6FA]">Excluded:</strong> Traditional cyberattacks without a
          substantiated AI connection, product announcements, marketing posts, opinion pieces, and
          general tutorials.
        </p>
      </section>

      <section className="bg-[#121E30] border border-[#26364B] rounded p-6 space-y-3 text-sm text-[#9AAABD] leading-relaxed">
        <h3 className="font-display text-base font-semibold text-[#F3F6FA]">
          02. AI Involvement Verification Statuses
        </h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-xs">
          <div className="bg-[#0E1726] border border-[#26364B] rounded p-3.5">
            <dt className="font-semibold text-[#36C99A]">Confirmed</dt>
            <dd className="mt-1">
              Explicitly established by an authoritative government advisory, official company
              disclosure, or credible corroborated reporting. Included in headline KPIs.
            </dd>
          </div>
          <div className="bg-[#0E1726] border border-[#26364B] rounded p-3.5">
            <dt className="font-semibold text-[#36A3FF]">Reported</dt>
            <dd className="mt-1">
              Credible publication explicitly describes AI involvement and material impact, without
              independent official confirmation yet. Included in headline KPIs.
            </dd>
          </div>
          <div className="bg-[#0E1726] border border-[#26364B] rounded p-3.5">
            <dt className="font-semibold text-[#F5C451]">Suspected</dt>
            <dd className="mt-1">
              AI involvement is suggested but insufficiently supported. Isolated in the Watchlist and
              excluded from all headline totals.
            </dd>
          </div>
          <div className="bg-[#0E1726] border border-[#26364B] rounded p-3.5">
            <dt className="font-semibold text-[#9AAABD]">Unverified</dt>
            <dd className="mt-1">
              Insufficient evidence or metadata to substantiate AI linkage or victim identity.
              Excluded from all headline totals.
            </dd>
          </div>
        </dl>
      </section>

      <section className="bg-[#121E30] border border-[#26364B] rounded p-6 space-y-3 text-sm text-[#9AAABD] leading-relaxed">
        <h3 className="font-display text-base font-semibold text-[#F3F6FA]">
          03. Deterministic Processing & Company Identification
        </h3>
        <p>
          Global AI CyberWatch does <strong className="text-[#F3F6FA]">not</strong> use a mandatory
          LLM or paid AI verification API. Articles are processed by deterministic Python rules in{' '}
          <code className="font-mono text-xs text-[#F3F6FA]">/scripts/classify_incidents.py</code>{' '}
          using keyword extraction, exclusion filters, source credibility scoring, and conservative
          entity matching. When a victim cannot be reliably identified, it is labeled{' '}
          <strong className="text-[#F3F6FA]">Undisclosed Organisation</strong>.
        </p>
      </section>

      <section className="bg-[#121E30] border border-[#26364B] rounded p-6 space-y-3 text-sm text-[#9AAABD] leading-relaxed">
        <h3 className="font-display text-base font-semibold text-[#F3F6FA]">
          04. Financial Loss Classification & Currency Normalization
        </h3>
        <p>Every monetary amount is assigned one of five strict classes:</p>
        <ol className="list-decimal pl-5 space-y-1">
          <li>Confirmed direct financial loss (included in headline totals).</li>
          <li>Reported estimated financial loss (included separately in headline totals).</li>
          <li>Ransom demand (always excluded from actual loss totals).</li>
          <li>Potential financial exposure (always excluded from actual loss totals).</li>
          <li>Unknown or undisclosed (displayed as NOT DISCLOSED, never inferred).</li>
        </ol>
        <p>
          Non-USD amounts are converted using static reference rates stored with an explicit{' '}
          <code className="font-mono text-xs text-[#F3F6FA]">exchange_rate_date</code> in{' '}
          <code className="font-mono text-xs text-[#F3F6FA]">/data/metadata.json</code>. The
          original currency and figure are always retained alongside any USD normalization.
        </p>
      </section>

      <section className="bg-[#121E30] border border-[#26364B] rounded p-6 space-y-3 text-sm text-[#9AAABD] leading-relaxed">
        <h3 className="font-display text-base font-semibold text-[#F3F6FA]">
          05. Deduplication, Geography & Update Cadence
        </h3>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="text-[#F3F6FA]">Deduplication:</strong> Normalized URLs and title
            token similarity merge corroborating articles into one incident record, preferring
            official advisories as the primary source so incidents and losses are never
            double-counted.
          </li>
          <li>
            <strong className="text-[#F3F6FA]">Geography:</strong> Map markers represent the{' '}
            <em className="text-[#F3F6FA]">affected organization&apos;s country</em> — never an
            assumed attacker location. If only a country is confirmed, country centroid coordinates
            from <code className="font-mono text-xs text-[#F3F6FA]">/data/countries.json</code> are
            used instead of inventing city coordinates.
          </li>
          <li>
            <strong className="text-[#F3F6FA]">Automation:</strong> GitHub Actions executes every
            15 minutes (subject to GitHub scheduler load), committing updates only when dataset
            contents change.
          </li>
          <li>
            <strong className="text-[#F3F6FA]">Historical Retention:</strong> Verified past
            incidents are permanently retained even after disappearing from recent GDELT windows.
          </li>
        </ul>
      </section>

      <section className="bg-[#121E30] border border-[#26364B] rounded p-6 space-y-2 text-xs text-[#9AAABD] leading-relaxed">
        <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
          06. Source Attribution & Limitations
        </h3>
        <p>
          Global news discovery uses the keyless public GDELT DOC 2.0 API (gdeltproject.org).
          Publisher feeds are read via open public RSS endpoints from CISA, FBI IC3, ENISA,
          BleepingComputer, The Hacker News, SecurityWeek, Dark Reading, CyberScoop,
          KrebsOnSecurity, BBC News, The Guardian, and CNBC. Paywalled content is never scraped or
          bypassed. Every incident links directly back to the original publisher article.
        </p>
      </section>
    </div>
  );
}
