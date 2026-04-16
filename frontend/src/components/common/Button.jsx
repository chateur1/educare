import { clsx } from 'clsx'

const VARIANTS = {
  primary:   'btn-primary',
  secondary: 'btn-secondary',
  danger:    'btn-danger',
  ghost:     'font-bold text-blue-600 hover:bg-blue-50 active:scale-95 rounded-2xl px-8 py-4 transition-all duration-150 cursor-pointer bg-transparent border-none',
}

const SIZES = {
  sm:  'text-base  px-5  py-2.5',
  md:  '',
  lg:  'text-2xl   px-10 py-5',
}

export default function Button({
  children,
  variant  = 'primary',
  size     = 'md',
  disabled = false,
  loading  = false,
  className,
  ...props
}) {
  return (
    <button
      className={clsx(
        VARIANTS[variant],
        size !== 'md' && SIZES[size],
        (disabled || loading) && 'opacity-50 cursor-not-allowed pointer-events-none',
        'select-none',
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading
        ? <span className="inline-flex items-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
            </svg>
            Chargement…
          </span>
        : children
      }
    </button>
  )
}
