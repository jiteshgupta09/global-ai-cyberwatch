interface KpiCardProps {
  label: string;
  value: string;
  subtext: string;
  accent?: 'default' | 'critical' | 'accent' | 'high' | 'low';
  active?: boolean;
  onClick?: () => void;
}

export function KpiCard({
  label,
  value,
  subtext,
  accent = 'default',
  active = false,
  onClick,
}: KpiCardProps) {
  const valueColor =
    accent === 'critical'
      ? 'text-[#FF4D5A]'
      : accent === 'high'
        ? 'text-[#FF9F43]'
        : accent === 'accent'
          ? 'text-[#36A3FF]'
          : accent === 'low'
            ? 'text-[#36C99A]'
            : 'text-[#F3F6FA]';

  const baseClass = `text-left w-full rounded p-4 flex flex-col justify-between min-h-[116px] transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF] ${
    active
      ? 'bg-[#19283C] border-[#36A3FF]'
      : 'bg-[#121E30] border-[#26364B] hover:bg-[#162439] hover:border-[#36A3FF]/50'
  }`;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`${baseClass} cursor-pointer`}
      >
        <div className="flex items-start justify-between gap-2 w-full">
          <span className="text-[12.5px] font-medium text-[#AAB9CC] leading-snug">{label}</span>
          {active && (
            <span className="text-[11px] font-semibold text-[#36A3FF] shrink-0">Active</span>
          )}
        </div>
        <span
          className={`mt-2 font-display text-[28px] leading-none font-bold tracking-tight tabular-nums ${valueColor}`}
        >
          {value}
        </span>
        <span className="mt-2 text-xs text-[#AAB9CC] tabular-nums leading-snug">{subtext}</span>
      </button>
    );
  }

  return (
    <div className={baseClass}>
      <p className="text-[12.5px] font-medium text-[#AAB9CC] leading-snug">{label}</p>
      <p
        className={`mt-2 font-display text-[28px] leading-none font-bold tracking-tight tabular-nums ${valueColor}`}
      >
        {value}
      </p>
      <p className="mt-2 text-xs text-[#AAB9CC] tabular-nums leading-snug">{subtext}</p>
    </div>
  );
}
