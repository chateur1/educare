import { useNavigate } from 'react-router-dom'

export default function NotFound() {
  const navigate = useNavigate()
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 animate-fade-in">
      
      <h1 className="font-extrabold text-8xl text-blue-200 mb-2"
          style={{ fontFamily:"'Baloo 2',cursive" }}>404</h1>
      <h2 className="font-bold text-3xl text-blue-900 mb-3">Page introuvable</h2>
      <p className="text-gray-500 mb-8 max-w-sm">
        Cette page n'existe pas ou a été déplacée.
      </p>
      <button className="btn-primary" onClick={() => navigate('/')}>
        Retour à l'accueil
      </button>
    </div>
  )
}
