const STYLES = {
  Shortlisted: "bg-shortlisted/10 text-shortlisted border-shortlisted/30",
  "Under Review": "bg-review/10 text-review border-review/30",
  Rejected: "bg-rejected/10 text-rejected border-rejected/30",
};

export default function StatusBadge({ status, overridden }) {
  const cls = STYLES[status] || "bg-ink/10 text-ink border-ink/20";
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cls}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status}
      {overridden ? <span className="text-[10px] opacity-70">(HR)</span> : null}
    </span>
  );
}
