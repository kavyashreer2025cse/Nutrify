const jwt = require('jsonwebtoken')
const userModel = require('../models/userSchema')

const middleware = async (req, res, next) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).send({ message: 'Unauthorized User' })
  }

  const token = auth.split(' ')[1]
  if (!token) {
    return res.status(401).send({ message: 'Unauthorized User' })
  }

  try {
    const decoded = jwt.verify(token, process.env.secret_key)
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

