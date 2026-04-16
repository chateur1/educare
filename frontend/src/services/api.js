import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('educare_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('educare_token')
        localStorage.removeItem('educare_user')
        window.location.href = '/login'
      }
    }
    return Promise.reject(err.response?.data ?? { message: err.message })
  }
)

export default api
