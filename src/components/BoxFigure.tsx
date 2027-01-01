const net = [
  { name: 'Top', x: 110, y: 20, width: 120, height: 60, fill: 'fill-ring' },
  { name: 'Left', x: 50, y: 80, width: 60, height: 140, fill: 'fill-primary-hover' },
  { name: 'Front', x: 110, y: 80, width: 120, height: 140, fill: 'fill-primary' },
  { name: 'Right', x: 230, y: 80, width: 60, height: 140, fill: 'fill-primary-hover' },
  { name: 'Back', x: 290, y: 80, width: 120, height: 140, fill: 'fill-primary' },
  { name: 'Bottom', x: 110, y: 220, width: 120, height: 60, fill: 'fill-ring' },
]

export function BoxFigure() {
  return (
    <svg viewBox="0 0 640 300" className="w-full" role="img" aria-label="Six flat sides, named front, back, left, right, top and bottom, folded into a box">
      {net.map(({ name, x, y, width, height, fill }) => (
        <g key={name}>
          <rect x={x} y={y} width={width} height={height} className={`${fill} stroke-card`} strokeWidth="2" />
          <text
            x={x + width / 2}
            y={y + height / 2}
            textAnchor="middle"
            dominantBaseline="central"
            className={`text-[15px] font-medium ${fill === 'fill-ring' ? 'fill-primary-deep' : 'fill-card'}`}
          >
            {name}
          </text>
        </g>
      ))}
      <path d="M432 150h34m-9-8 9 8-9 8" className="fill-none stroke-muted-foreground" strokeWidth="2" />
      <g className="stroke-card" strokeWidth="2">
        <path d="M490 98 540 72 620 88 572 116z" className="fill-ring" />
        <path d="M490 98 572 116V236L490 214z" className="fill-primary" />
        <path d="M572 116 620 88V204L572 236z" className="fill-primary-hover" />
      </g>
    </svg>
  )
}
