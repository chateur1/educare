import { clsx } from 'clsx'

const COLORS = {
  blue:   'bg-blue-500',
  green:  'bg-green-500',
  yellow: 'bg-yellow-500',
  red:    'bg-red-500',
}

export default function ProgressBar({ value = 0, max = 100, color = 'blue', label, showPct = false, className }) {
  const pct = Math.min(100, Math.max(0, Math.round((value / max) * 100)))
  return (
    <div className={clsx('w-full', className)}>
      {(label || showPct) && (
        <div className="flex justify-between text-sm font-semibold text-gray-600 mb-1">
          {label && <span>{label}</span>}
          {showPct && <span>{pct}%</span>}
        </div>
      )}
      <div
        className="h-3 bg-blue-100 rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemax={max}
        aria-label={label}
      >
        <div
          className={clsx('h-full rounded-full progress-fill', COLORS[color] ?? COLORS.blue)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
