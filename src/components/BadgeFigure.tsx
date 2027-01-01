const starPoints = Array.from({ length: 10 }, (_, i) => {
  const radius = i % 2 ? 46 : 96
  const angle = (i * Math.PI) / 5 - Math.PI / 2
  return [Math.round(radius * Math.cos(angle)), Math.round(radius * Math.sin(angle))]
})
const star = starPoints.join(' ')
const layers = Array.from({ length: 30 }, (_, i) => 30 - i)

export function BadgeFigure() {
  return (
    <svg viewBox="0 0 600 440" className="w-full" role="img" aria-label="A star badge outlined in a picture, then shown as a thick 3D cutout">
      <rect width="600" height="440" rx="8" className="fill-primary-deep" />
      <g transform="translate(36 48)">
        <rect width="250" height="250" rx="4" className="fill-card" />
        <rect y="180" width="250" height="70" className="fill-border" />
        <g transform="translate(125 128)">
          <polygon points={star} className="fill-primary" />
          <circle r="24" className="fill-accent" />
          <polygon points={star} className="fill-none stroke-ring" strokeWidth="3" />
          {starPoints.map(([x, y]) => (
            <circle key={`${x},${y}`} cx={x} cy={y} r="6" className="fill-card stroke-primary-deep" strokeWidth="2" />
          ))}
        </g>
      </g>
      <g transform="translate(410 250) skewY(-10) scale(1.2 1.36)">
        {layers.map((depth) => (
          <polygon key={depth} points={star} transform={`translate(${depth} 0)`} className="fill-ring" />
        ))}
        <polygon points={star} className="fill-primary" />
        <circle r="24" className="fill-accent" />
      </g>
      <text x="36" y="332" className="fill-card text-[17px] font-medium">Picture and outline</text>
      <text x="36" y="356" className="fill-border text-[15px]">10 points</text>
      <text x="350" y="412" className="fill-card text-[17px] font-medium">star-badge.glb</text>
    </svg>
  )
}
