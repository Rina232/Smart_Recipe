/** Единственная точка HTTP-запросов Vue к FastAPI.
 * В dev Vite проксирует /api на localhost:8000, поэтому HttpOnly cookie
 * передаётся браузером автоматически и не хранится в JavaScript.
 */
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function api(path, body = {}, method = 'POST') {
  let response
  try {
    response = await fetch(`/api/${path}`, {
      method,
      credentials: 'same-origin',
      headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
      body: method === 'POST' ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Нет соединения с backend. Проверьте, запущен ли FastAPI на порту 8000.', 0)
  }

  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const detail = data?.detail
    let message = typeof detail === 'string'
      ? detail
      : Array.isArray(detail) ? detail.map((v) => v.msg).filter(Boolean).join('; ') : ''
    if (!message) message = `Ошибка сервера (${response.status})`
    throw new ApiError(message, response.status)
  }
  return data
}
