import axios from 'axios'

const api = axios.create({ baseURL: '/api/' })

const AUTH_PATHS = ['auth/login/', 'auth/register/']

api.interceptors.request.use((config) => {
  const isAuthEndpoint = AUTH_PATHS.some(path => config.url?.includes(path))
  const token = localStorage.getItem('access_token')
  if (token && !isAuthEndpoint) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      const refresh = localStorage.getItem('refresh_token')
      if (refresh) {
        try {
          const { data } = await axios.post('/api/token/refresh/', { refresh })
          localStorage.setItem('access_token', data.access)
          original.headers.Authorization = `Bearer ${data.access}`
          return api(original)
        } catch {
          localStorage.clear()
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

export default api
