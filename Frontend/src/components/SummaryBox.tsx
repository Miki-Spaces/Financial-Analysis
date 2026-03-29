type SummaryBoxProps = {
  title: string;
  value: number | string;
  helperText?: string;
};

export default function SummaryBox({ title, value, helperText }: SummaryBoxProps) {
  return (
    <div className="rounded-2xl border border-gray-700 bg-gray-900/70 p-5 shadow-xl">
      <p className="text-xs uppercase tracking-widest text-gray-400">{title}</p>
      <p className="mt-2 text-3xl font-semibold text-cyan-300">{value}</p>
      {helperText ? <p className="mt-1 text-xs text-gray-500">{helperText}</p> : null}
    </div>
  );
}
