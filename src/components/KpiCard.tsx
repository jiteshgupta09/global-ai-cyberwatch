interface KpiCardProps {
  label: string;
  value: string;
  subtext: string;
  accent?: 'default' | 'critical' | 'accent' | 'high' | 'low';
}

export function KpiCard({label, value, subtext, accent = 'default'}: KpiCardProps) {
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

  return (
    <div className="bg-[#121E30] border border-[#26364B] rounded p-4 flex flex-col justify-between min-h-[112px]">
      <p className="text-xs font-medium text-[#9AAABD] leading-snug">{label}</p>
      <p className={`mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums ${valueColor}`}>
        {value}
      </p>
      <p className="mt-1.5 text-[11px] text-[#9AAABD] tabular-nums leading-snug">{subtext}</p>
    </div>
  );
}
