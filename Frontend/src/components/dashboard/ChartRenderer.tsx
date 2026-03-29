import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  RadarChart,
  Radar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Cell,
} from "recharts";

export type ChartType = "bar" | "pie" | "radar";

export type ChartDatum = {
  name: string;
  value: number;
};

type Props = {
  type: ChartType;
  data: ChartDatum[];
  getColor?: (name: string, index: number) => string;
};

const PIE_COLORS = ["#2ad1c0", "#ff8f5a", "#60a5fa", "#facc15", "#4ade80"];

const tooltipStyles = {
  contentStyle: {
    borderRadius: "12px",
    border: "1px solid rgba(148, 163, 184, 0.35)",
    background: "rgba(9, 15, 30, 0.92)",
    color: "#e2e8f0",
  },
  labelStyle: { color: "#f8fafc", fontWeight: 600 },
};

type PieTooltipItem = {
  name?: string;
  value?: number;
  color?: string;
};

function PieTooltipContent({
  active,
  payload,
}: {
  active?: boolean;
  payload?: PieTooltipItem[];
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0];
  const category = item.name ?? "-";
  const percent = typeof item.value === "number" ? `${item.value.toFixed(1)}%` : "-";

  return (
    <div className="rounded-xl border border-slate-100/20 bg-slate-950/95 px-3 py-2 text-slate-100 shadow-[0_10px_25px_rgba(2,6,23,0.55)]">
      <p className="text-[11px] uppercase tracking-[0.16em] text-slate-300">Category</p>
      <p className="mt-0.5 text-sm font-semibold text-white">{category}</p>
      <p className="mt-1 inline-flex items-center gap-2 text-base font-bold text-cyan-100">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.color ?? "#2ad1c0" }}
          aria-hidden="true"
        />
        {percent}
      </p>
    </div>
  );
}

const ChartRenderer = ({ type, data, getColor }: Props) => {
  if (!data.length) {
    return (
      <p className="rounded-xl border border-slate-300/20 bg-slate-900/55 px-4 py-3 text-sm text-slate-300">
        No chart data available.
      </p>
    );
  }

  if (type === "bar") {
    return (
      <div className="h-[260px] w-full sm:h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid stroke="rgba(148,163,184,0.22)" strokeDasharray="3 3" />
            <XAxis dataKey="name" stroke="#cbd5e1" />
            <YAxis stroke="#cbd5e1" />
            <Tooltip {...tooltipStyles} />
            <Bar dataKey="value" fill="#2ad1c0" radius={[10, 10, 0, 0]}>
              {data.map((entry, index) => (
                <Cell
                  key={`bar-${entry.name}`}
                  fill={getColor ? getColor(entry.name, index) : PIE_COLORS[index % PIE_COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (type === "pie") {
    return (
      <div className="h-[260px] w-full sm:h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" outerRadius={115}>
              {data.map((entry, index) => (
                <Cell
                  key={`pie-${entry.name}`}
                  fill={getColor ? getColor(entry.name, index) : PIE_COLORS[index % PIE_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<PieTooltipContent />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full sm:h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data}>
          <PolarGrid stroke="rgba(148,163,184,0.28)" />
          <PolarAngleAxis dataKey="name" stroke="#cbd5e1" />
          <PolarRadiusAxis stroke="#cbd5e1" />
          <Radar dataKey="value" stroke="#2ad1c0" fill="#2ad1c0" fillOpacity={0.42} />
          <Tooltip {...tooltipStyles} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ChartRenderer;

