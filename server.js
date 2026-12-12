require('dotenv').config()

const app = require('./app')
const connectDB = require('./config/db')

const PORT = process.env.PORT || process.env.port || 3000

const startServer = async () => {
  if (!process.env.secret_key && !process.env.SECRET_KEY && !process.env.JWT_SECRET) {
    console.warn('Warning: JWT secret (secret_key) is not set in environment variables.')
  }

  try {
    await connectDB()
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server Is Running On Port ${PORT}`)
    })
  } catch (err) {
    console.error('Server startup aborted due to database connection error:', err.message)
    process.exit(1)
  }
}

startServer()
