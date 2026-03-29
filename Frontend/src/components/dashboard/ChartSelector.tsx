import type { ChartType } from "./ChartRenderer";

type Props = {
  value: ChartType | null;
  onChange: (value: ChartType) => void;
};

const chartOptions: Array<{ label: string; value: ChartType }> = [
  { label: "Bar", value: "bar" },
  { label: "Pie", value: "pie" },
  { label: "Radar", value: "radar" },
];

const ChartSelector = ({ value, onChange }: Props) => {
  return (
    <div className="stagger-enter inline-flex w-full rounded-full border border-slate-300/25 bg-slate-900/60 p-1.5 sm:w-auto" style={{ animationDelay: "200ms" }}>
      {chartOptions.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`flex-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-all sm:flex-none sm:px-4 sm:text-sm ${
            value === option.value
              ? "bg-cyan-300/20 text-cyan-100 shadow-[0_6px_18px_rgba(42,209,192,0.24)]"
              : "text-slate-300 hover:text-white"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};

export default ChartSelector;

