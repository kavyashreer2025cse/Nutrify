const limit = require('express-rate-limit')

const range = limit.rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Try Again Later after 5 min' }
})

module.exports = range
