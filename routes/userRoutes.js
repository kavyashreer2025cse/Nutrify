const express = require('express')
const router = express.Router()

const {
  Register,
  Login,
  GetMe,
  UpdateMe,
  GetAllUsers,
  CreateUserByAdmin,
  UpdateUserByAdmin,
  DeleteUserByAdmin
} = require('../controllers/userController')
const { middleware, adminMiddleware } = require('../middlewares/AuthMidlleware')
const rateLimit = require('../middlewares/rateLimiter')

router.post('/login', rateLimit, Login)
router.post('/register', rateLimit, Register)
router.post('/resgister', rateLimit, Register)

router.get('/me', middleware, GetMe)
router.put('/me', middleware, UpdateMe)

router.get('/users', middleware, adminMiddleware, GetAllUsers)
router.post('/users', middleware, adminMiddleware, CreateUserByAdmin)
router.put('/users/:id', middleware, adminMiddleware, UpdateUserByAdmin)
router.delete('/users/:id', middleware, adminMiddleware, DeleteUserByAdmin)

module.exports = router
