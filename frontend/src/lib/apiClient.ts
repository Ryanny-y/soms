const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api'
const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '')

export async function apiClient<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('soms.token')
  const isFormData = options.body instanceof FormData
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`)
  }

  return response.json() as Promise<T>
}

export function backendAssetUrl(path: string) {
  if (!path || path.startsWith('http') || !path.startsWith('/uploads/')) {
    return path
  }
  return `${API_ORIGIN}${path}`
}
