const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://nutrify-1-3ows.onrender.com').replace(/\/$/, '')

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
 * Formats YYYY-MM-DD as YYYY-MM-DDT12:00:00 so `new Date(req.params.date)`
 * resolves to the same local calendar day across all timezones.
 */
export function toBackendDateQueryParam(dateInput = new Date()) {
  const ymd = typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)
    ? dateInput
    : toInputDateString(dateInput)
  return `${ymd}T12:00:00`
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

async function rawRequest(path, { method = 'GET', body, token, timeoutMs = 15000 } = {}) {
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
    const error = new Error(
      'Unable to connect to the Nutrify backend server at ' + API_BASE_URL + '. Please ensure the backend is running.'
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
    const msg =
      typeof data === 'string' && data.trim()
        ? `${data}. Rate limit allows 5 attempts every 5 minutes.`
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
    const data = await requestWithFallback('/register', '/api/users/register', {
      method: 'POST',
      body: payload,
      timeoutMs: 12000
    })
    return data
  },

  async login(credentials) {
    const data = await requestWithFallback('/login', '/api/users/login', {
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
    const data = await requestWithFallback('/foods', '/api/foods/foods', {
      method: 'GET',
      token
    })
    return Array.isArray(data) ? data : []
  },

  async searchFoods(name, token) {
    const encoded = encodeURIComponent(name.trim())
    const data = await requestWithFallback(`/foods/${encoded}`, `/api/foods/foods/${encoded}`, {
      method: 'GET',
      token
    })
    return Array.isArray(data) ? data : []
  },

  async addFoodTrack({ userId, foodId, date, quantity }, token) {
    const formattedDate = toBackendDateString(date)
    return requestWithFallback('/addFoodTrack', '/api/tracks/addFoodTrack', {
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
    const data = await requestWithFallback(`/mytrack/${userId}`, `/api/tracks/mytrack/${userId}`, {
      method: 'GET',
      token
    })
    return Array.isArray(data) ? data : []
  },

  async getUserTrackByDate(userId, dateInput, token) {
    const dateParam = encodeURIComponent(toBackendDateQueryParam(dateInput))
    const data = await requestWithFallback(
      `/mytrack/${userId}/${dateParam}`,
      `/api/tracks/mytrack/${userId}/${dateParam}`,
      {
        method: 'GET',
        token
      }
    )
    return Array.isArray(data) ? data : []
  },

  async getMe(token) {
    const data = await requestWithFallback('/me', '/api/users/me', {
      method: 'GET',
      token
    })
    return data?.user || data
  },

  async updateMe(payload, token) {
    const data = await requestWithFallback('/me', '/api/users/me', {
      method: 'PUT',
      token,
      body: payload
    })
    return data?.user || data
  },

  async getAllUsers(token) {
    const data = await requestWithFallback('/users', '/api/users', {
      method: 'GET',
      token
    })
    return Array.isArray(data) ? data : []
  },

  async createUser(payload, token) {
    return requestWithFallback('/users', '/api/users', {
      method: 'POST',
      token,
      body: payload
    })
  },

  async updateUser(userId, payload, token) {
    return requestWithFallback(`/users/${userId}`, `/api/users/${userId}`, {
      method: 'PUT',
      token,
      body: payload
    })
  },

  async deleteUser(userId, token) {
    return requestWithFallback(`/users/${userId}`, `/api/users/${userId}`, {
      method: 'DELETE',
      token
    })
  },

  async addNewDish(dishPayload, token) {
    return requestWithFallback('/addNewDish', '/api/foods/addNewDish', {
      method: 'POST',
      token,
      body: dishPayload
    })
  },

  async updateDish(foodId, dishPayload, token) {
    return requestWithFallback(`/foods/${foodId}`, `/api/foods/${foodId}`, {
      method: 'PUT',
      token,
      body: dishPayload
    })
  },

  async deleteDish(foodId, token) {
    return requestWithFallback(`/foods/${foodId}`, `/api/foods/${foodId}`, {
      method: 'DELETE',
      token
    })
  },

  async updateFoodTrack(trackId, payload, token) {
    const body = { ...payload }
    if (body.date) body.date = toBackendDateString(body.date)
    if (body.quantity !== undefined) body.quantity = Number(body.quantity)
    return requestWithFallback(`/mytrack/${trackId}`, `/api/tracks/mytrack/${trackId}`, {
      method: 'PUT',
      token,
      body
    })
  },

  async deleteFoodTrack(trackId, token) {
    return requestWithFallback(`/mytrack/${trackId}`, `/api/tracks/mytrack/${trackId}`, {
      method: 'DELETE',
      token
    })
  }
}
