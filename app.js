require('dotenv').config()

const fs = require('fs')
const path = require('path')
const express = require('express')
const mongoose = require('mongoose')
const helmet = require('helmet')
const cors = require('cors')

const userRoutes = require('./routes/userRoutes')
const foodRoutes = require('./routes/foodRoutes')
const trackRoutes = require('./routes/trackRouters')

const {
  GetAllUsers,
  CreateUserByAdmin,
  UpdateUserByAdmin,
  DeleteUserByAdmin
} = require('./controllers/userController')

const { Food, Search, UpdateFood, DeleteFood } = require('./controllers/foodController')
const { middleware, adminMiddleware } = require('./middlewares/AuthMidlleware')

const app = express()

// Required behind Render / reverse proxies so express-rate-limit uses real client IPs
app.set('trust proxy', 1)

app.use(express.json())

// Configure Helmet CSP to permit external dish images and Google Fonts used by the UI
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:', 'http:'],
        connectSrc: ["'self'", 'https:', 'http:'],
        upgradeInsecureRequests: null
      }
    }
  })
)

function buildAllowedOrigins() {
  const configured = [
    process.env.CLIENT_URL,
    process.env.FRONTEND_URL,
    process.env.RENDER_EXTERNAL_URL,
    ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : [])
  ]
    .map((origin) => (origin ? origin.trim().replace(/\/$/, '') : ''))
    .filter(Boolean)

  return new Set([
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...configured
  ])
}

const allowedOrigins = buildAllowedOrigins()

app.use(
  cors((req, callback) => {
    const origin = req.header('Origin')
    if (!origin) {
      return callback(null, { origin: true, credentials: true })
    }

    const normalizedOrigin = origin.replace(/\/$/, '')
    const hostHeader = req.header('Host')
    const isSameOrigin = Boolean(
      hostHeader &&
        (normalizedOrigin === `https://${hostHeader}` ||
          normalizedOrigin === `http://${hostHeader}`)
    )

    if (isSameOrigin || allowedOrigins.has(normalizedOrigin)) {
      return callback(null, { origin: true, credentials: true })
    }

    return callback(new Error(`Origin ${origin} not allowed by CORS`))
  })
)

// Health check endpoints
const healthHandler = (req, res) => {
  const dbReadyState = mongoose.connection.readyState
  res.status(200).json({
    status: 'ok',
    service: 'Nutrify API',
    database: dbReadyState === 1 ? 'connected' : 'disconnected'
  })
}

app.get('/health', healthHandler)
app.get('/api/health', healthHandler)

// User API routes
app.use('/api/users', userRoutes)
app.get('/api/users', middleware, adminMiddleware, GetAllUsers)
app.post('/api/users', middleware, adminMiddleware, CreateUserByAdmin)
app.put('/api/users/:id', middleware, adminMiddleware, UpdateUserByAdmin)
app.delete('/api/users/:id', middleware, adminMiddleware, DeleteUserByAdmin)

// Track API routes
app.use('/api/tracks', trackRoutes)

// Food API routes
app.use('/api/foods', foodRoutes)
app.get('/api/foods', middleware, Food)
app.get('/api/foods/search/:name', middleware, Search)
app.put('/api/foods/:id', middleware, adminMiddleware, UpdateFood)
app.delete('/api/foods/:id', middleware, adminMiddleware, DeleteFood)

// Root-level API routes (legacy frontend compatibility)
app.use('/', userRoutes)
app.use('/', trackRoutes)
app.use('/', foodRoutes)

// Return clean JSON 404 for unmatched /api routes before frontend fallback
app.use('/api', (req, res) => {
  res.status(404).json({ message: `API route not found: ${req.method} ${req.originalUrl}` })
})

// Serve production React frontend build
const frontendDistPath = path.join(__dirname, 'frontend', 'dist')
const frontendIndexPath = path.join(frontendDistPath, 'index.html')

if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath))
}

// React Router SPA fallback (Express 5 compatible regex excluding /api and /health)
app.get(/^(?!\/api(?:\/|$))(?!\/health(?:\/|$)).*/, (req, res) => {
  if (!fs.existsSync(frontendIndexPath)) {
    return res.status(503).json({
      message: 'Frontend build not found. Run `npm run build` to generate frontend/dist.'
    })
  }
  return res.sendFile(frontendIndexPath)
})

// Catch-all for unmatched non-GET methods outside /api
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` })
})

// Handle invalid JSON bodies, CORS errors, and unexpected Express errors cleanly
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON request body' })
  }

  if (err && /not allowed by CORS/i.test(err.message || '')) {
    return res.status(403).json({ message: err.message })
  }

  console.error(err)
  return res.status(err?.status || 500).json({
    message: err?.message || 'Server Failed To Run'
  })
})

module.exports = app
