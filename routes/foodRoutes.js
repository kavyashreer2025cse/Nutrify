const express = require('express')
const router = express.Router()

const { Food, AddNewFood, Search, UpdateFood, DeleteFood } = require('../controllers/foodController')
const { middleware, adminMiddleware } = require('../middlewares/AuthMidlleware')

router.get('/foods', middleware, Food)
router.get('/foods/:name', middleware, Search)
router.post('/addNewDish', middleware, adminMiddleware, AddNewFood)
router.put('/foods/:id', middleware, adminMiddleware, UpdateFood)
router.delete('/foods/:id', middleware, adminMiddleware, DeleteFood)

module.exports = router
