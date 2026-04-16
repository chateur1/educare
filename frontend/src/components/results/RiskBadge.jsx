import { clsx } from 'clsx'

const CONFIG = {
  low:      { label: 'Faible',  bg: 'bg-green-100',  text: 'text-green-700',  dot: 'bg-green-500',  icon: '✅' },
  moderate: { label: 'Modéré', bg: 'bg-yellow-100', text: 'text-yellow-700', dot: 'bg-yellow-500', icon: '⚠️' },
  high:     { label: 'Élevé',  bg: 'bg-red-100',    text: 'text-red-700',    dot: 'bg-red-500',    icon: '🔴' },
}

export default function RiskBadge({ level = 'low', label = '', size = 'md', showIcon = true }) {
  const cfg  = CONFIG[level] ?? CONFIG.low
  const sizes = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-3 py-1',
    lg: 'text-base px-4 py-1.5',
  }

  return (
    <span className={clsx(
      'inline-flex items-center gap-1.5 rounded-full font-bold',
      cfg.bg, cfg.text,
      sizes[size] ?? sizes.md
    )}>
      {showIcon && <span>{cfg.icon}</span>}
      {label && <span>{label} :</span>}
      {cfg.label}
    </span>
  )
}
