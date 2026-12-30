export function MethodologyPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#F3F6FA]">
          Methodology & Transparency
        </h1>
        <p className="mt-1.5 text-sm text-[#AAB9CC] leading-relaxed">
          Global AI CyberWatch tracks publicly reported major AI-related cyberattacks from trusted
          news organizations and official cybersecurity advisories. It does not measure every
          cyberattack occurring worldwide.
        </p>
      </div>

      <section className="bg-[#121E30] border border-[#26364B] rounded p-6 space-y-3 text-sm text-[#AAB9CC] leading-relaxed">
        <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
          01. Qualification Criteria
        </h2>
        <p>An incident qualifies for the primary dashboard only when it satisfies both rules:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="text-[#F3F6FA]">Credible AI Link:</strong> Evidence indicates either
            an <em className="text-[#F3F6FA]">AI-enabled attack</em> (such as deepfake fraud,
            AI-assisted phishing, ransomware, business email compromise, malware, or automated
            exploitation) or an <em className="text-[#F3F6FA]">attack targeting AI systems</em>{' '}
            (such as prompt injection, model poisoning, model theft, or AI platform compromise).
          </li>
          <li>
            <strong className="text-[#F3F6FA]">Material Significance:</strong> Critical
            infrastructure disruption, government or national security impact, financial institution
            compromise, significant healthcare or industrial outage, major data breach, large-scale
            fraud, confirmed financial loss, or widespread campaign impact.
          </li>
        </ul>
        <p>
          <strong className="text-[#F3F6FA]">Excluded:</strong> Traditional cyberattacks without a
          substantiated AI connection, product announcements, marketing posts, opinion pieces, and
          general tutorials.
        </p>
      </section>

      <section className="bg-[#121E30] border border-[#26364B] rounded p-6 space-y-3 text-sm text-[#AAB9CC] leading-relaxed">
        <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
          02. AI Involvement Verification Statuses
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-xs">
          <div className="bg-[#0E1726] border border-[#26364B] rounded p-4">
            <dt className="font-semibold text-[#36C99A] text-sm">Confirmed</dt>
            <dd className="mt-1.5 leading-relaxed">
              Explicitly established by an authoritative government advisory, official company
              disclosure, or credible corroborated reporting. Included in headline totals.
            </dd>
          </div>
          <div className="bg-[#0E1726] border border-[#26364B] rounded p-4">
            <dt className="font-semibold text-[#36A3FF] text-sm">Reported</dt>
            <dd className="mt-1.5 leading-relaxed">
              Credible publication explicitly describes AI involvement and material impact, without
              independent official confirmation yet. Included in headline totals.
            </dd>
          </div>
          <div className="bg-[#0E1726] border border-[#26364B] rounded p-4">
            <dt className="font-semibold text-[#F5C451] text-sm">Suspected</dt>
            <dd className="mt-1.5 leading-relaxed">
              AI involvement is suggested but insufficiently supported. Kept separately in the
              Watchlist and excluded from all headline totals.
            </dd>
          </div>
          <div className="bg-[#0E1726] border border-[#26364B] rounded p-4">
            <dt className="font-semibold text-[#F3F6FA] text-sm">Unverified</dt>
            <dd className="mt-1.5 leading-relaxed">
              Insufficient evidence to substantiate AI linkage or victim identity. Excluded from all
              headline totals.
            </dd>
          </div>
        </dl>
      </section>

      <section className="bg-[#121E30] border border-[#26364B] rounded p-6 space-y-3 text-sm text-[#AAB9CC] leading-relaxed">
        <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
          03. Financial Loss Classification & Currency Conversion
        </h2>
        <p>Every reported monetary figure is placed into one of five distinct categories:</p>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>Confirmed direct financial loss (included in headline totals).</li>
          <li>Reported estimated financial loss (shown separately in headline totals).</li>
          <li>Ransom demand (always excluded from actual loss totals).</li>
          <li>Potential financial exposure (always excluded from actual loss totals).</li>
          <li>Unknown or undisclosed (displayed as Not Disclosed, never estimated or guessed).</li>
        </ol>
        <p>
          Non-USD amounts are converted to USD using recorded reference exchange rates, with the
          exchange-rate date noted on the Financials page. The original currency and reported figure
          are always preserved alongside any USD value.
        </p>
      </section>

      <section className="bg-[#121E30] border border-[#26364B] rounded p-6 space-y-3 text-sm text-[#AAB9CC] leading-relaxed">
        <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
          04. Deduplication, Geography & Update Frequency
        </h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="text-[#F3F6FA]">Avoiding Duplicate Counts:</strong> Multiple articles
            covering the same incident are merged into a single record, prioritizing official
            disclosures and government advisories so incidents and losses are never double-counted.
          </li>
          <li>
            <strong className="text-[#F3F6FA]">Victim-Location Mapping:</strong> Map markers show
            the <em className="text-[#F3F6FA]">affected organization&apos;s country</em> — never an
            assumed attacker origin. When only a country is confirmed, country-level positioning is
            used rather than inventing a city location.
          </li>
          <li>
            <strong className="text-[#F3F6FA]">Update Schedule:</strong> Public news sources are
            checked automatically throughout the day, and verified past incidents remain preserved
            for historical trend tracking.
          </li>
        </ul>
      </section>

      <section className="bg-[#121E30] border border-[#26364B] rounded p-6 space-y-2 text-sm text-[#AAB9CC] leading-relaxed">
        <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
          05. Source Attribution & Limitations
        </h2>
        <p>
          Global coverage draws from public news discovery services and open publisher feeds from
          CISA, FBI IC3, ENISA, BleepingComputer, The Hacker News, SecurityWeek, Dark Reading,
          CyberScoop, KrebsOnSecurity, BBC News, The Guardian, and CNBC. Paywalled articles are
          never bypassed, and every listed incident links directly back to its original publisher.
        </p>
      </section>
    </div>
  );
}
