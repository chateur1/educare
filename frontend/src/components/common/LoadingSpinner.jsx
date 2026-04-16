import { clsx } from 'clsx'

export default function LoadingSpinner({ size = 'md', text = 'Chargement…', fullScreen = false }) {
  const sizes = { sm: 'h-6 w-6', md: 'h-10 w-10', lg: 'h-16 w-16' }

  const inner = (
    <div className="flex flex-col items-center justify-center gap-3">
      <svg
        className={clsx('animate-spin text-blue-500', sizes[size] ?? sizes.md)}
        fill="none" viewBox="0 0 24 24"
      >
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
      </svg>
      {text && <p className="text-blue-600 font-semibold text-sm">{text}</p>}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-blue-50 flex items-center justify-center z-50">
        {inner}
      </div>
    )
  }

  return inner
}
