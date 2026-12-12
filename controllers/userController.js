const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const userModel = require('../models/userSchema')
const trackModel = require('../models/trackSchema')

function getJwtSecret() {
  return process.env.secret_key || process.env.SECRET_KEY || process.env.JWT_SECRET
}

function sanitizeUser(user) {
  if (!user) return null
  return {
    _id: user._id,
    id: String(user._id),
    name: user.name,
    age: user.age,
    email: user.email,
    height: user.height,
    weight: user.weight,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  }
}

const Register = async (req, res) => {
  const userCred = { ...req.body }
  try {
    if (!userCred.email || !String(userCred.email).trim()) {
      return res.status(400).send({ message: 'Email is required' })
    }
    userCred.email = String(userCred.email).trim().toLowerCase()
    if (userCred.name) userCred.name = String(userCred.name).trim()

    if (!userCred.password || String(userCred.password).length < 8) {
      return res.status(400).send({ message: 'Password must be at least 8 characters' })
    }

    const existing = await userModel.findOne({ email: userCred.email })
    if (existing) {
      return res.status(409).send({ message: 'Email already registered' })
    }

    if (!userCred.role) {
      userCred.role = 'user'
    }

    const hashP = await bcrypt.hash(userCred.password, 10)
    userCred.password = hashP
    const created = await userModel.create(userCred)
    return res.status(201).send({
      message: 'Registered successfully',
      user: sanitizeUser(created)
    })
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).send({ message: 'Email already registered' })
    }
    if (err.name === 'ValidationError') {
      const firstMsg = Object.values(err.errors)[0]?.message || 'Validation failed'
      return res.status(400).send({ message: firstMsg })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const Login = async (req, res) => {
  const userCred = req.body || {}
  try {
    if (!userCred.email || !userCred.password) {
      return res.status(400).send({ message: 'Email and password are required' })
    }

    const normalizedEmail = String(userCred.email).trim().toLowerCase()
    let data = await userModel.findOne({ email: normalizedEmail })
    if (!data && normalizedEmail !== String(userCred.email).trim()) {
      data = await userModel.findOne({ email: String(userCred.email).trim() })
    }
    if (!data) {
      return res.status(404).send({ message: 'No user found' })
    }

    const success = await bcrypt.compare(userCred.password, data.password)
    if (!success) {
      return res.status(401).send({ message: 'Incorrect password' })
    }

    const jwtSecret = getJwtSecret()
    if (!jwtSecret) {
      console.error('JWT secret is not configured in environment variables')
      return res.status(500).send({ message: 'Server authentication configuration error' })
    }

    jwt.sign(
      { id: data._id, role: data.role, email: data.email },
      jwtSecret,
      { expiresIn: '7d' },
      (err, token) => {
        if (err || !token) {
          return res.status(500).send({ message: 'Token Not Generated' })
        }
        return res.status(200).send({
          message: 'User login successfully',
          token,
          user: sanitizeUser(data)
        })
      }
    )
  } catch (err) {
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const GetMe = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id).select('-password')
    if (!user) {
      return res.status(404).send({ message: 'User not found' })
    }
    return res.status(200).send({ user: sanitizeUser(user) })
  } catch (err) {
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const UpdateMe = async (req, res) => {
  try {
    const body = req.body || {}
    const allowedUpdates = {}
    if (body.name !== undefined) allowedUpdates.name = String(body.name).trim()
    if (body.age !== undefined) allowedUpdates.age = Number(body.age)
    if (body.height !== undefined) {
      const h = Number(body.height)
      if (!Number.isFinite(h) || h <= 0) {
        return res.status(400).send({ message: 'Height must be a positive number' })
      }
      allowedUpdates.height = h
    }
    if (body.weight !== undefined) {
      const w = Number(body.weight)
      if (!Number.isFinite(w) || w <= 0) {
        return res.status(400).send({ message: 'Weight must be a positive number' })
      }
      allowedUpdates.weight = w
    }

    const updated = await userModel
      .findByIdAndUpdate(req.user.id, allowedUpdates, { new: true, runValidators: true })
      .select('-password')

    if (!updated) {
      return res.status(404).send({ message: 'User not found' })
    }

    return res.status(200).send({
      message: 'Profile updated successfully',
      user: sanitizeUser(updated)
    })
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      const firstMsg = err.errors
        ? Object.values(err.errors)[0]?.message || 'Validation failed'
        : 'Invalid profile field value'
      return res.status(400).send({ message: firstMsg })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const GetAllUsers = async (req, res) => {
  try {
    const data = await userModel.find({}, { password: 0 }).sort({ createdAt: -1 })
    return res.status(200).send(data)
  } catch (err) {
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const CreateUserByAdmin = async (req, res) => {
  const userCred = { ...req.body }
  try {
    if (!userCred.email || !String(userCred.email).trim()) {
      return res.status(400).send({ message: 'Email is required' })
    }
    userCred.email = String(userCred.email).trim().toLowerCase()
    if (userCred.name) userCred.name = String(userCred.name).trim()

    if (!userCred.password || String(userCred.password).length < 8) {
      return res.status(400).send({ message: 'Password must be at least 8 characters' })
    }

    const existing = await userModel.findOne({ email: userCred.email })
    if (existing) {
      return res.status(409).send({ message: 'Email already registered' })
    }

    userCred.password = await bcrypt.hash(userCred.password, 10)
    const created = await userModel.create(userCred)
    return res.status(201).send({
      message: 'User created successfully',
      user: sanitizeUser(created)
    })
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).send({ message: 'Email already registered' })
    }
    if (err.name === 'ValidationError') {
      const firstMsg = Object.values(err.errors)[0]?.message || 'Validation failed'
      return res.status(400).send({ message: firstMsg })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const UpdateUserByAdmin = async (req, res) => {
  const { id } = req.params
  try {
    const updates = {}
    if (req.body.name !== undefined) updates.name = String(req.body.name).trim()
    if (req.body.age !== undefined) updates.age = Number(req.body.age)
    if (req.body.email !== undefined) updates.email = String(req.body.email).trim().toLowerCase()
    if (req.body.height !== undefined) updates.height = Number(req.body.height)
    if (req.body.weight !== undefined) updates.weight = Number(req.body.weight)
    if (req.body.role !== undefined) updates.role = req.body.role

    if (req.body.password !== undefined && String(req.body.password).trim() !== '') {
      if (String(req.body.password).length < 8) {
        return res.status(400).send({ message: 'Password must be at least 8 characters' })
      }
      updates.password = await bcrypt.hash(String(req.body.password), 10)
    }

    if (updates.email) {
      const conflict = await userModel.findOne({ email: updates.email, _id: { $ne: id } })
      if (conflict) {
        return res.status(409).send({ message: 'Email already registered' })
      }
    }

    const updated = await userModel
      .findByIdAndUpdate(id, updates, { new: true, runValidators: true })
      .select('-password')

    if (!updated) {
      return res.status(404).send({ message: 'User not found' })
    }

    return res.status(200).send({
      message: 'User updated successfully',
      user: sanitizeUser(updated)
    })
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).send({ message: 'Email already registered' })
    }
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      const firstMsg = err.errors
        ? Object.values(err.errors)[0]?.message || 'Validation failed'
        : 'Invalid user ID or data'
      return res.status(400).send({ message: firstMsg })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const DeleteUserByAdmin = async (req, res) => {
  const { id } = req.params
  try {
    if (String(req.user.id) === String(id)) {
      return res.status(400).send({ message: 'You cannot delete your own active admin account' })
    }

    const deleted = await userModel.findByIdAndDelete(id)
    if (!deleted) {
      return res.status(404).send({ message: 'User not found' })
    }

    await trackModel.deleteMany({ userId: id })
    return res.status(200).send({ message: 'User deleted successfully' })
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).send({ message: 'Invalid user ID' })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

module.exports = {
  Register,
  Login,
  GetMe,
  UpdateMe,
  GetAllUsers,
  CreateUserByAdmin,
  UpdateUserByAdmin,
  DeleteUserByAdmin
}
