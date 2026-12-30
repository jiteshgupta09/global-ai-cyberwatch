import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {FinancialBreakdown} from '../utils/analytics';
import {formatUsd} from '../utils/formatters';

const TOOLTIP_STYLE = {
  backgroundColor: '#0E1726',
  border: '1px solid #26364B',
  borderRadius: '6px',
  color: '#F3F6FA',
  fontSize: '12px',
};

export function MonthlyFinancialTrendChart({data}: {data: FinancialBreakdown['byMonth']}) {
  if (data.length === 0) {
    return (
      <div className="h-[260px] flex items-center justify-center text-xs text-[#9AAABD]">
        No monthly confirmed or estimated financial loss series available yet.
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{top: 10, right: 16, left: 10, bottom: 8}}>
        <CartesianGrid stroke="#26364B" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" tick={{fill: '#9AAABD', fontSize: 11}} stroke="#26364B" />
        <YAxis tickFormatter={(v) => formatUsd(v, true)} tick={{fill: '#9AAABD', fontSize: 11}} stroke="#26364B" />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(val: unknown) => formatUsd(Number(val), false)} />
        <Legend wrapperStyle={{fontSize: '11px'}} />
        <Area
          type="monotone"
          dataKey="confirmed"
          stackId="1"
          name="Confirmed Direct Loss"
          stroke="#FF4D5A"
          fill="#FF4D5A"
          fillOpacity={0.22}
        />
        <Area
          type="monotone"
          dataKey="estimated"
          stackId="1"
          name="Estimated Loss"
          stroke="#FF9F43"
          fill="#FF9F43"
          fillOpacity={0.18}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CountryLossBarChart({data}: {data: FinancialBreakdown['byCountry']}) {
  if (data.length === 0) {
    return (
      <div className="h-[240px] flex items-center justify-center text-xs text-[#9AAABD]">
        Country-wise reported losses populate once verified monetary disclosures are recorded.
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data.slice(0, 10)} layout="vertical" margin={{top: 8, right: 20, left: 10, bottom: 8}}>
        <CartesianGrid stroke="#26364B" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tickFormatter={(v) => formatUsd(v, true)} tick={{fill: '#9AAABD', fontSize: 11}} stroke="#26364B" />
        <YAxis type="category" dataKey="country" width={120} tick={{fill: '#F3F6FA', fontSize: 11}} stroke="#26364B" />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(val: unknown) => formatUsd(Number(val), false)} cursor={{fill: '#19283C'}} />
        <Bar dataKey="total" name="Reported Loss (USD)" fill="#36A3FF" radius={[0, 3, 3, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function IndustryLossStackedChart({data}: {data: FinancialBreakdown['byIndustry']}) {
  if (data.length === 0) {
    return (
      <div className="h-[240px] flex items-center justify-center text-xs text-[#9AAABD]">
        No industry loss breakdown available yet.
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data.slice(0, 10)} layout="vertical" margin={{top: 8, right: 20, left: 10, bottom: 8}}>
        <CartesianGrid stroke="#26364B" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tickFormatter={(v) => formatUsd(v, true)} tick={{fill: '#9AAABD', fontSize: 11}} stroke="#26364B" />
        <YAxis type="category" dataKey="industry" width={160} tick={{fill: '#F3F6FA', fontSize: 10}} stroke="#26364B" />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(val: unknown) => formatUsd(Number(val), false)} cursor={{fill: '#19283C'}} />
        <Legend wrapperStyle={{fontSize: '11px'}} />
        <Bar dataKey="confirmed" stackId="loss" name="Confirmed Direct" fill="#FF4D5A" />
        <Bar dataKey="estimated" stackId="loss" name="Estimated" fill="#FF9F43" radius={[0, 3, 3, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
