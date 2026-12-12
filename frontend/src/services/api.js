const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

let unauthorizedHandler = null

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn
}

export function getApiBaseUrl() {
  return API_BASE_URL
}

export function decodeJwt(token) {
  if (!token || typeof token !== 'string') return null
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(jsonPayload)
  } catch {
    return null
  }
}

export function toInputDateString(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Matches backend date formatting in Nutrify/index.js line 240:
 * Userdate.getDate() + "/" + (Userdate.getMonth() + 1) + "/" + Userdate.getFullYear()
 */
export function toBackendDateString(dateInput = new Date()) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split('-').map(Number)
    return `${d}/${m}/${y}`
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
}

/**
 * Formats YYYY-MM-DD cleanly so backend `formatBackendDate` resolves the exact
 * calendar day without server timezone drift.
 */
export function toBackendDateQueryParam(dateInput = new Date()) {
  return typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)
    ? dateInput
    : toInputDateString(dateInput)
}

export function normalizeBackendDateToYmd(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return ''
  // Backend D/M/YYYY format
  const slashMatch = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (slashMatch) {
    const [, day, month, year] = slashMatch
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  }
  // ISO or YYYY-MM-DD fallback
  const parsed = new Date(dateStr)
  if (!Number.isNaN(parsed.getTime())) {
    return toInputDateString(parsed)
  }
  return ''
}

async function parseResponseBody(response) {
  const contentType = response.headers.get('content-type') || ''
  const rawText = await response.text()
  if (!rawText) return null
  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(rawText)
    } catch {
      return rawText
    }
  }
  try {
    return JSON.parse(rawText)
  } catch {
    return rawText
  }
}

async function rawRequest(path, { method = 'GET', body, token, timeoutMs = 30000 } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  const headers = {}
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal
    })
    const data = await parseResponseBody(response)
    return { response, data }
  } catch (err) {
    if (err.name === 'AbortError') {
      const error = new Error(
        'The server took too long to respond. If registering, please check whether this email is already registered or ensure MongoDB is running.'
      )
      error.code = 'TIMEOUT'
      throw error
    }
    const targetLabel = API_BASE_URL ? ` at ${API_BASE_URL}` : ''
    const error = new Error(
      `Unable to connect to the Nutrify backend server${targetLabel}. Please ensure the backend is running.`
    )
    error.code = 'NETWORK_ERROR'
    throw error
  } finally {
    clearTimeout(timer)
  }
}

async function requestWithFallback(primaryPath, fallbackPath, options = {}) {
  let result = await rawRequest(primaryPath, options)
  if (
    fallbackPath &&
    result.response.status === 404 &&
    typeof result.data === 'string' &&
    /Cannot (GET|POST|PUT|DELETE)/i.test(result.data)
  ) {
    result = await rawRequest(fallbackPath, options)
  }

  const { response, data } = result

  if (response.status === 429) {
    const serverMsg =
      data && typeof data === 'object' && data.message
        ? data.message
        : typeof data === 'string' && data.trim()
        ? data.trim()
        : ''
    const msg = serverMsg
      ? `${serverMsg} Please wait a few minutes before trying again.`
      : 'Too many attempts. Please wait 5 minutes before trying again.'
    const err = new Error(msg)
    err.status = 429
    throw err
  }

  if (response.status === 401 || response.status === 403) {
    const message = (data && data.message) || 'Unauthorized access'
    if (response.status === 403 || message.toLowerCase().includes('only admins') || message.toLowerCase().includes('forbidden')) {
      const err = new Error(
        message.toLowerCase().includes('only admins')
          ? 'Administrator privileges are required for this action.'
          : message
      )
      err.status = response.status
      err.isPermissionError = true
      throw err
    }
    if (message.toLowerCase().includes('incorrect password')) {
      const err = new Error('Incorrect password. Please check your password and try again.')
      err.status = 401
      throw err
    }
    if (unauthorizedHandler) {
      unauthorizedHandler(message)
    }
    const err = new Error(
      message === 'Invalid Token'
        ? 'Your session token is invalid or expired. Please sign in again.'
        : 'Your session has expired. Please sign in again.'
    )
    err.status = 401
    throw err
  }

  if (!response.ok) {
    const errMsg =
      (data && typeof data === 'object' && data.message) ||
      (typeof data === 'string' && data) ||
      `Request failed with status ${response.status}`
    if (response.status === 404 && /no user found/i.test(errMsg)) {
      const err = new Error('No account found with that email address.')
      err.status = 404
      throw err
    }
    if (response.status === 401 && /incorrect password/i.test(errMsg)) {
      const err = new Error('Incorrect password. Please check your password and try again.')
      err.status = 401
      throw err
    }
    const err = new Error(errMsg)
    err.status = response.status
    throw err
  }

  return data
}

export const api = {
  async register(payload) {
    const data = await requestWithFallback('/api/users/register', '/register', {
      method: 'POST',
      body: payload,
      timeoutMs: 30000
    })
    return data
  },

  async login(credentials) {
    const data = await requestWithFallback('/api/users/login', '/login', {
      method: 'POST',
      body: credentials
    })

    // Support legacy HTTP 200 string "no user found" or { message: "Incorrect password" }
    if (typeof data === 'string') {
      if (data.toLowerCase().includes('no user found')) {
        throw new Error('No account found with that email address.')
      }
      throw new Error(data)
    }

    if (!data || !data.token) {
      const msg = (data && data.message) || 'Unable to log in. Please verify your credentials.'
      if (msg.toLowerCase().includes('incorrect password')) {
        throw new Error('Incorrect password. Please check your password and try again.')
      }
      throw new Error(msg)
    }

    return data
  },

  async getFoods(token) {
    const data = await requestWithFallback('/api/foods', '/foods', {
      method: 'GET',
      token
    })
    return Array.isArray(data) ? data : []
  },

  async searchFoods(name, token) {
    const encoded = encodeURIComponent(name.trim())
    const data = await requestWithFallback(`/api/foods/search/${encoded}`, `/api/foods/foods/${encoded}`, {
      method: 'GET',
      token
    })
    return Array.isArray(data) ? data : []
  },

  async addFoodTrack({ userId, foodId, date, quantity }, token) {
    const formattedDate = toBackendDateString(date)
    return requestWithFallback('/api/tracks/addFoodTrack', '/addFoodTrack', {
      method: 'POST',
      token,
      body: {
        userId,
        foodId,
        date: formattedDate,
        quantity: Number(quantity)
      }
    })
  },

  async getUserTrackHistory(userId, token) {
    const data = await requestWithFallback(`/api/tracks/mytrack/${userId}`, `/mytrack/${userId}`, {
      method: 'GET',
      token
    })
    return Array.isArray(data) ? data : []
  },

  async getUserTrackByDate(userId, dateInput, token) {
    const dateParam = encodeURIComponent(toBackendDateQueryParam(dateInput))
    const data = await requestWithFallback(
      `/api/tracks/mytrack/${userId}/${dateParam}`,
      `/mytrack/${userId}/${dateParam}`,
      {
        method: 'GET',
        token
      }
    )
    return Array.isArray(data) ? data : []
  },

  async getMe(token) {
    const data = await requestWithFallback('/api/users/me', '/me', {
      method: 'GET',
      token
    })
    return data?.user || data
  },

  async updateMe(payload, token) {
    const data = await requestWithFallback('/api/users/me', '/me', {
      method: 'PUT',
      token,
      body: payload
    })
    return data?.user || data
  },

  async getAllUsers(token) {
    const data = await requestWithFallback('/api/users', '/users', {
      method: 'GET',
      token
    })
    return Array.isArray(data) ? data : []
  },

  async createUser(payload, token) {
    return requestWithFallback('/api/users', '/users', {
      method: 'POST',
      token,
      body: payload
    })
  },

  async updateUser(userId, payload, token) {
    return requestWithFallback(`/api/users/${userId}`, `/users/${userId}`, {
      method: 'PUT',
      token,
      body: payload
    })
  },

  async deleteUser(userId, token) {
    return requestWithFallback(`/api/users/${userId}`, `/users/${userId}`, {
      method: 'DELETE',
      token
    })
  },

  async addNewDish(dishPayload, token) {
    return requestWithFallback('/api/foods/addNewDish', '/addNewDish', {
      method: 'POST',
      token,
      body: dishPayload
    })
  },

  async updateDish(foodId, dishPayload, token) {
    return requestWithFallback(`/api/foods/${foodId}`, `/foods/${foodId}`, {
      method: 'PUT',
      token,
      body: dishPayload
    })
  },

  async deleteDish(foodId, token) {
    return requestWithFallback(`/api/foods/${foodId}`, `/foods/${foodId}`, {
      method: 'DELETE',
      token
    })
  },

  async updateFoodTrack(trackId, payload, token) {
    const body = { ...payload }
    if (body.date) body.date = toBackendDateString(body.date)
    if (body.quantity !== undefined) body.quantity = Number(body.quantity)
    return requestWithFallback(`/api/tracks/mytrack/${trackId}`, `/mytrack/${trackId}`, {
      method: 'PUT',
      token,
      body
    })
  },

  async deleteFoodTrack(trackId, token) {
    return requestWithFallback(`/api/tracks/mytrack/${trackId}`, `/mytrack/${trackId}`, {
      method: 'DELETE',
      token
    })
  }
}
