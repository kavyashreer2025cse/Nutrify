require('dotenv').config()

const app = require('./app')
const connectDB = require('./config/db')

const PORT = process.env.PORT || process.env.port || 3000

const startServer = async () => {
  try {
    await connectDB()
    app.listen(PORT, () => {
      console.log(`Server Is Running On Port ${PORT}`)
    })
  } catch (err) {
    console.error('Server startup aborted due to database connection error:', err.message)
    process.exit(1)
  }
}

startServer()
   