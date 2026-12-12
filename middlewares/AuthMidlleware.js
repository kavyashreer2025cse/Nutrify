const jwt = require('jsonwebtoken')
const userModel = require('../models/userSchema')

function getJwtSecret() {
  return process.env.secret_key || process.env.SECRET_KEY || process.env.JWT_SECRET
}

const middleware = async (req, res, next) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).send({ message: 'Unauthorized User' })
  }

  const token = auth.split(' ')[1]
  if (!token) {
    return res.status(401).send({ message: 'Unauthorized User' })
  }

  const jwtSecret = getJwtSecret()
  if (!jwtSecret) {
    console.error('JWT secret is not configured in environment variables')
    return res.status(500).send({ message: 'Server authentication configuration error' })
  }

  try {
    const decoded = jwt.verify(token, jwtSecret)
    if (!decoded || !decoded.id) {
      return res.status(401).send({ message: 'Invalid Token' })
    }

    const dbUser = await userModel.findById(decoded.id).select('-password')
    if (!dbUser) {
      return res.status(401).send({ message: 'Invalid Token' })
    }

    req.user = {
      id: String(dbUser._id),
      role: dbUser.role,
      email: dbUser.email,
      name: dbUser.name
    }
    next()
  } catch (err) {
    return res.status(401).send({ message: 'Invalid Token' })
  }
}

const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).send({ message: 'Forbidden: only Admins are allowed' })
  }
  next()
}

module.exports = { middleware, adminMiddleware }

