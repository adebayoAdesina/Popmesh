const corners = [
  [60, 62],
  [190, 34],
  [190, 206],
  [60, 170],
]

export function StraightenFigure() {
  return (
    <svg viewBox="0 0 460 240" className="w-full" role="img" aria-label="Four corners marked on a side seen at an angle, then the same side straightened">
      <rect x="20" y="10" width="210" height="220" rx="4" className="fill-card" />
      <polygon points={corners.join(' ')} className="fill-primary" />
      <path d="M60 98 190 77V111L60 125z" className="fill-accent" />
      <polygon points={corners.join(' ')} className="fill-none stroke-ring" strokeWidth="3" />
      {corners.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="12" className="fill-card stroke-primary-deep" strokeWidth="2" />
          <text x={x} y={y} textAnchor="middle" dominantBaseline="central" className="fill-primary-deep text-[14px] font-semibold">
            {i + 1}
          </text>
        </g>
      ))}
      <path d="M250 120h34m-9-8 9 8-9 8" className="fill-none stroke-card" strokeWidth="2" />
      <rect x="304" y="48" width="130" height="144" className="fill-primary" />
      <rect x="304" y="96" width="130" height="28" className="fill-accent" />
    </svg>
  )
}
