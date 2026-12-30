import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const TOOLTIP_STYLE = {
  backgroundColor: '#0E1726',
  border: '1px solid #26364B',
  borderRadius: '6px',
  color: '#F3F6FA',
  fontSize: '12px',
};

interface TimelinePoint {
  bucket: string;
  total: number;
  aiEnabled: number;
  aiTargeted: number;
  generalCyber: number;
  lossUsd: number;
}

export function IncidentTimelineChart({data}: {data: TimelinePoint[]}) {
  if (data.length === 0) {
    return (
      <div className="h-[240px] flex items-center justify-center text-xs text-[#9AAABD]">
        Chronological incident trends will render once qualifying incidents are ingested.
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{top: 10, right: 16, left: 0, bottom: 8}}>
        <CartesianGrid stroke="#26364B" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="bucket" tick={{fill: '#9AAABD', fontSize: 11}} stroke="#26364B" />
        <YAxis allowDecimals={false} tick={{fill: '#9AAABD', fontSize: 11}} stroke="#26364B" />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{fill: '#19283C'}} />
        <Legend wrapperStyle={{fontSize: '11px'}} />
        <Bar dataKey="aiEnabled" stackId="cat" name="AI-Enabled Attacks" fill="#36A3FF" />
        <Bar dataKey="aiTargeted" stackId="cat" name="Targeting AI Systems" fill="#FF9F43" />
        <Bar dataKey="generalCyber" stackId="cat" name="Cyberattacks (Non-AI / Unspecified)" fill="#A78BFA" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
