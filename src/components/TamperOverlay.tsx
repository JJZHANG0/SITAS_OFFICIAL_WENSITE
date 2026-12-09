import { useId } from 'react'

export function TamperOverlay({ grid, bad }: { grid: [number, number]; bad: number[] }) {
  const pattern = useId()
  const [rows, columns] = grid

  return (
    <svg className="vmap__overlay" viewBox={`0 0 ${columns} ${rows}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id={pattern} width="0.35" height="0.35" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="0.35" stroke="#fff" strokeWidth="0.12" />
        </pattern>
      </defs>
      {bad.map(index => (
        <rect key={index} x={index % columns} y={Math.floor(index / columns)} width="1" height="1" fill={`url(#${pattern})`} stroke="#fff" strokeWidth="0.08" />
      ))}
    </svg>
  )
}
