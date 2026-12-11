const mongoose = require('mongoose')

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URL)
    console.log('Connected To Database')
  } catch (err) {
    console.error('Failed to connect with MongoDB:', err.message)
    throw err
  }
}

module.exports = connectDB
