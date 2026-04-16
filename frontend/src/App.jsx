import { useEffect } from 'react'
import Navbar    from '@/components/layout/Navbar'
import AppRouter from '@/routes/AppRouter'
import { useAuth } from '@/context/AuthContext'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { useLocalStorage } from '@/hooks/useLocalStorage'

export default function App() {
  const { loading } = useAuth()
  const [dyslexic]  = useLocalStorage('educare_dyslexic', false)

  // Apply dyslexic font globally
  useEffect(() => {
    document.documentElement.setAttribute('data-dyslexic', String(dyslexic))
  }, [dyslexic])

  if (loading) return <LoadingSpinner fullScreen text="Chargement d'Educare…" />

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6 pb-24 md:pb-6">
        <AppRouter />
      </main>
    </div>
  )
}
