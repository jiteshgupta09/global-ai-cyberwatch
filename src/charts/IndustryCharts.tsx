import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {IndustryStatsRow} from '../utils/analytics';
import {formatUsd} from '../utils/formatters';

const CHART_COLORS = [
  '#36A3FF',
  '#FF9F43',
  '#36C99A',
  '#F5C451',
  '#FF4D5A',
  '#7C8FFF',
  '#38BDF8',
  '#A78BFA',
  '#FB7185',
  '#2DD4BF',
  '#FBBF24',
  '#94A3B8',
  '#64748B',
];

const TOOLTIP_STYLE = {
  backgroundColor: '#0E1726',
  border: '1px solid #26364B',
  borderRadius: '6px',
  color: '#F3F6FA',
  fontSize: '12px',
};

interface IndustryChartProps {
  rows: IndustryStatsRow[];
  onSelectIndustry?: (industryName: string) => void;
}

function extractIndustry(entry: unknown): string | undefined {
  if (!entry || typeof entry !== 'object') return undefined;
  const rec = entry as {industry?: unknown; payload?: {industry?: unknown}};
  if (typeof rec.industry === 'string') return rec.industry;
  if (rec.payload && typeof rec.payload.industry === 'string') return rec.payload.industry;
  return undefined;
}

export function IndustryDistributionBar({rows, onSelectIndustry}: IndustryChartProps) {
  const active = rows.filter((r) => r.count > 0);
  if (active.length === 0) {
    return (
      <div className="h-[280px] flex items-center justify-center text-xs text-[#9AAABD]">
        No verified incidents yet to plot industry distribution.
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={active} layout="vertical" margin={{top: 8, right: 20, left: 10, bottom: 8}}>
        <CartesianGrid stroke="#26364B" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={{fill: '#9AAABD', fontSize: 11}} stroke="#26364B" />
        <YAxis
          type="category"
          dataKey="shortName"
          width={145}
          tick={{fill: '#F3F6FA', fontSize: 11}}
          stroke="#26364B"
        />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{fill: '#19283C'}} />
        <Bar
          dataKey="count"
          name="Incidents"
          fill="#36A3FF"
          radius={[0, 3, 3, 0]}
          onClick={(entry) => {
            const industry = extractIndustry(entry);
            if (industry && onSelectIndustry) onSelectIndustry(industry);
          }}
          style={{cursor: onSelectIndustry ? 'pointer' : 'default'}}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function IndustryShareDonut({rows, onSelectIndustry}: IndustryChartProps) {
  const active = rows.filter((r) => r.count > 0);
  if (active.length === 0) {
    return (
      <div className="h-[280px] flex items-center justify-center text-xs text-[#9AAABD]">
        Industry share appears once qualifying incidents are recorded.
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={active}
          dataKey="count"
          nameKey="shortName"
          innerRadius={62}
          outerRadius={104}
          paddingAngle={2}
          onClick={(entry) => {
            const industry = extractIndustry(entry);
            if (industry && onSelectIndustry) onSelectIndustry(industry);
          }}
          style={{cursor: onSelectIndustry ? 'pointer' : 'default'}}
        >
          {active.map((entry, idx) => (
            <Cell key={entry.industry} fill={CHART_COLORS[idx % CHART_COLORS.length]} stroke="#080D18" strokeWidth={1.5} />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend wrapperStyle={{fontSize: '11px', color: '#9AAABD'}} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function IndustryLossesBar({rows, onSelectIndustry}: IndustryChartProps) {
  const active = rows.filter((r) => r.lossUsd > 0).sort((a, b) => b.lossUsd - a.lossUsd);
  if (active.length === 0) {
    return (
      <div className="h-[260px] flex items-center justify-center text-xs text-[#9AAABD]">
        No publicly disclosed confirmed or estimated financial losses recorded yet.
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={active} margin={{top: 8, right: 16, left: 10, bottom: 28}}>
        <CartesianGrid stroke="#26364B" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="shortName"
          tick={{fill: '#9AAABD', fontSize: 10}}
          angle={-25}
          textAnchor="end"
          interval={0}
          stroke="#26364B"
        />
        <YAxis tickFormatter={(v) => formatUsd(v, true)} tick={{fill: '#9AAABD', fontSize: 11}} stroke="#26364B" />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(val: unknown) => formatUsd(Number(val), false)}
          cursor={{fill: '#19283C'}}
        />
        <Bar
          dataKey="lossUsd"
          name="Reported Loss (USD)"
          fill="#FF9F43"
          radius={[3, 3, 0, 0]}
          onClick={(entry) => {
            const industry = extractIndustry(entry);
            if (industry && onSelectIndustry) onSelectIndustry(industry);
          }}
          style={{cursor: onSelectIndustry ? 'pointer' : 'default'}}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function IndustrySeverityStackedBar({rows, onSelectIndustry}: IndustryChartProps) {
  const active = rows.filter((r) => r.count > 0);
  if (active.length === 0) {
    return (
      <div className="h-[260px] flex items-center justify-center text-xs text-[#9AAABD]">
        Severity distribution populates automatically as incidents arrive.
      </div>
    );
  }
  const handleSelect = (entry: unknown) => {
    const industry = extractIndustry(entry);
    if (industry && onSelectIndustry) onSelectIndustry(industry);
  };
  const barStyle = {cursor: onSelectIndustry ? 'pointer' : 'default'};
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={active} margin={{top: 8, right: 16, left: 0, bottom: 28}}>
        <CartesianGrid stroke="#26364B" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="shortName"
          tick={{fill: '#9AAABD', fontSize: 10}}
          angle={-25}
          textAnchor="end"
          interval={0}
          stroke="#26364B"
        />
        <YAxis allowDecimals={false} tick={{fill: '#9AAABD', fontSize: 11}} stroke="#26364B" />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{fill: '#19283C'}} />
        <Legend wrapperStyle={{fontSize: '11px'}} />
        <Bar dataKey="critical" stackId="sev" name="Critical" fill="#FF4D5A" onClick={handleSelect} style={barStyle} />
        <Bar dataKey="high" stackId="sev" name="High" fill="#FF9F43" onClick={handleSelect} style={barStyle} />
        <Bar dataKey="medium" stackId="sev" name="Medium" fill="#F5C451" onClick={handleSelect} style={barStyle} />
        <Bar dataKey="low" stackId="sev" name="Low" fill="#36C99A" radius={[3, 3, 0, 0]} onClick={handleSelect} style={barStyle} />
      </BarChart>
    </ResponsiveContainer>
  );
}
