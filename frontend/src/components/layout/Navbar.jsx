import { Link, useLocation, useNavigate } from 'react-router-dom'
import { clsx }                           from 'clsx'
import { useAuth }                        from '@/context/AuthContext'
import NotificationBell                   from '@/components/common/NotificationBell'

const ROLE_LINKS = {
  child: [
    { to: '/child',   label: 'Accueil'   },
    { to: '/results', label: 'Résultats' },
  ],
  teacher: [
    { to: '/teacher',      label: 'Dashboard'  },
    { to: '/screening',    label: 'Séance'     },
    { to: '/intervention', label: 'Programmes' },
  ],
  parent: [
    { to: '/parent',       label: 'Mon enfant' },
    { to: '/intervention', label: 'Programmes' },
  ],
  doctor: [
    { to: '/doctor', label: 'Confirmations' },
  ],
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const { pathname }     = useLocation()
  const navigate         = useNavigate()
  const links            = ROLE_LINKS[user?.role] ?? []

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 select-none shrink-0">
          <span className="text-3xl leading-none">🦉</span>
          <span className="font-extrabold text-xl text-blue-700 hidden sm:block"
                style={{ fontFamily: "'Baloo 2', cursive" }}>
            Educare
          </span>
        </Link>

        {/* Desktop navigation */}
        {user && (
          <nav className="hidden md:flex items-center gap-1 flex-1 ml-6">
            {links.map(link => (
              <Link key={link.to} to={link.to}
                className={clsx(
                  'px-3 py-2 rounded-lg font-semibold text-sm transition-colors whitespace-nowrap',
                  pathname.startsWith(link.to)
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-blue-600'
                )}>
                {link.label}
              </Link>
            ))}
          </nav>
        )}

        {/* Right section */}
        <div className="flex items-center gap-1 shrink-0">
          {user && <NotificationBell />}

          {user ? (
            <>
              <Link to="/settings"
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg
                           text-sm font-semibold text-gray-500 hover:bg-gray-50 transition-colors">
                <span className="max-w-[120px] truncate">{user.name}</span>
              </Link>
              <button onClick={handleLogout}
                className="text-sm font-semibold text-red-500 hover:text-red-700
                           transition-colors px-3 py-1.5 rounded-lg hover:bg-red-50 border border-red-100">
                Deconnexion
              </button>
            </>
          ) : (
            <Link to="/login" className="btn-primary text-sm px-5 py-2">
              Connexion
            </Link>
          )}
        </div>
      </div>

      {/* Mobile bottom navigation */}
      {user && links.length > 0 && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white
                        border-t border-gray-100 flex z-40">
          {[...links, { to: '/settings', label: 'Parametres' }].map(link => (
            <Link key={link.to} to={link.to}
              className={clsx(
                'flex-1 flex flex-col items-center justify-center py-3 transition-colors text-xs font-semibold',
                pathname.startsWith(link.to) ? 'text-blue-600' : 'text-gray-400'
              )}>
              {link.label.split(' ')[0]}
            </Link>
          ))}
        </nav>
      )}
    </header>
  )
}
