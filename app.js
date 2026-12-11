require('dotenv').config()

const express = require('express')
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
const { Food, UpdateFood, DeleteFood } = require('./controllers/foodController')
const { middleware, adminMiddleware } = require('./middlewares/AuthMidlleware')

const app = express()

app.use(express.json())
app.use(helmet())
app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:5174'
    ],
    credentials: true
  })
)

app.get('/health', (req, res) => {
  res.status(200).send({ status: 'ok', service: 'Nutrify API' })
})

// Modular /api/* endpoints (registered before parameterized :id routes so /me wins)
app.use('/api/users', userRoutes)
app.get('/api/users', middleware, adminMiddleware, GetAllUsers)
app.post('/api/users', middleware, adminMiddleware, CreateUserByAdmin)
app.put('/api/users/:id', middleware, adminMiddleware, UpdateUserByAdmin)
app.delete('/api/users/:id', middleware, adminMiddleware, DeleteUserByAdmin)

app.use('/api/tracks', trackRoutes)

app.use('/api/foods', foodRoutes)
app.get('/api/foods', middleware, Food)
app.put('/api/foods/:id', middleware, adminMiddleware, UpdateFood)
app.delete('/api/foods/:id', middleware, adminMiddleware, DeleteFood)

// Root-level endpoints matching project.txt & frontend services
app.use('/', userRoutes)
app.use('/', trackRoutes)
app.use('/', foodRoutes)

// Handle invalid JSON bodies and unexpected Express errors cleanly
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).send({ message: 'Invalid JSON request body' })
  }
  console.error(err)
  return res.status(err?.status || 500).send({ message: err?.message || 'Server Failed To Run' })
})

module.exports = app
