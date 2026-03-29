type Props = {
  title: string;
  value: number | string;
  color?: "cyan" | "green" | "yellow" | "red";
};

const accentClassMap: Record<NonNullable<Props["color"]>, string> = {
  cyan: "from-cyan-300/30 to-cyan-500/20 border-cyan-300/45 text-cyan-100",
  green: "from-emerald-300/30 to-emerald-500/20 border-emerald-300/45 text-emerald-100",
  yellow: "from-amber-300/30 to-orange-500/20 border-amber-300/45 text-amber-100",
  red: "from-rose-300/30 to-rose-500/20 border-rose-300/45 text-rose-100",
};

const StatsCard = ({ title, value, color = "cyan" }: Props) => {
  const accentClass = accentClassMap[color];

  return (
    <article className="stagger-enter rounded-2xl border border-slate-300/25 bg-slate-950/45 p-5 shadow-xl backdrop-blur" style={{ animationDelay: "120ms" }}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-300">{title}</p>
        <div className={`rounded-full border bg-gradient-to-br px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] ${accentClass}`}>
          live
        </div>
      </div>
      <p className="mt-4 text-4xl font-bold text-white">{value}</p>
    </article>
  );
};

export default StatsCard;

