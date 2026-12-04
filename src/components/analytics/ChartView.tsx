import React from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const PALETTE = ["#059669", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#84cc16", "#f97316", "#ec4899", "#6366f1"];

/** labels + one series, the shape the analytics charts build */
export interface ChartViewData {
  labels: string[];
  datasets: { label?: string; data: number[]; backgroundColor?: string | string[]; borderColor?: string }[];
}

interface Props {
  type: "line" | "bar" | "doughnut";
  data: ChartViewData;
  /** value in the tooltip */
  format: (v: number) => string;
  /** value on the Y axis (short) */
  axisFormat?: (v: number) => string;
}

const tooltipStyle = { borderRadius: 12, border: "1px solid #e5e7eb", boxShadow: "0 4px 12px rgba(0,0,0,.06)", fontSize: 13 };

/** The analytics charts (line / bar / doughnut) on the app's one chart library, Recharts */
const ChartView: React.FC<Props> = ({ type, data, format, axisFormat = format }) => {
  const set = data.datasets[0] ?? { data: [] };
  const bg = set.backgroundColor;
  // a list colours each bar / slice; one colour colours every bar (a doughnut always needs distinct slices)
  const colorAt = (i: number) => (Array.isArray(bg) ? bg[i % bg.length] : bg && type === "bar" ? bg : PALETTE[i % PALETTE.length]);
  const rows = data.labels.map((name, i) => ({ name, value: Number(set.data[i]) || 0 }));
  const label = set.label || "";
  const tip = (v: number | string) => [format(Number(v)), label];

  if (type === "doughnut") {
    const total = rows.reduce((t, r) => t + r.value, 0);
    return (
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={rows} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={1} stroke="#fff" strokeWidth={2}>
            {rows.map((_, i) => (
              <Cell key={i} fill={colorAt(i)} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${format(Number(v))}${total ? ` (${((Number(v) / total) * 100).toFixed(1)}%)` : ""}`, label]} />
          <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  const axes = (
    <>
      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
      <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} tickLine={false} axisLine={{ stroke: "#cbd5e1" }} interval="preserveStartEnd" />
      <YAxis orientation="right" tick={{ fontSize: 12, fill: "#64748b" }} tickLine={false} axisLine={false} tickFormatter={(v) => axisFormat(Number(v))} width={96} />
      <Tooltip contentStyle={tooltipStyle} formatter={tip} />
    </>
  );

  if (type === "line") {
    const color = set.borderColor && set.borderColor !== "#ffffff" ? set.borderColor : PALETTE[0];
    return (
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="chartViewFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.25} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          {axes}
          <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} fill="url(#chartViewFill)" dot={{ r: 3, fill: color }} activeDot={{ r: 5 }} />
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        {axes}
        <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={48}>
          {rows.map((_, i) => (
            <Cell key={i} fill={colorAt(i)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

export default ChartView;
