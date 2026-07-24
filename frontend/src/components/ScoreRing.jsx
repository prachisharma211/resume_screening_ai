const TIER_COLORS = {
  high: { stroke: "#16A34A", bg: "#DCFCE7", text: "#15803D" },
  mid: { stroke: "#D97706", bg: "#FEF3C7", text: "#B45309" },
  low: { stroke: "#DC2626", bg: "#FEE2E2", text: "#B91C1C" },
};

function getTier(score) {
  if (score >= 65) return "high";
  if (score >= 40) return "mid";
  return "low";
}

export default function ScoreRing({ score = 0, size = 64, strokeWidth = 6, label }) {
  const tier = getTier(score);
  const colors = TIER_COLORS[tier];
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-1" style={{ width: size }}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#EEF0F3"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={colors.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference}
            style={{
              "--ring-circumference": circumference,
              "--ring-offset": offset,
            }}
            className="animate-ring-fill"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="font-mono-num font-semibold"
            style={{ color: colors.text, fontSize: size * 0.26 }}
          >
            {Math.round(score)}
          </span>
        </div>
      </div>
      {label && <span className="text-xs text-ink/50">{label}</span>}
    </div>
  );
}

export { getTier, TIER_COLORS };
