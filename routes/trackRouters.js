const express = require('express')
const router = express.Router()

const {
  TrackByDate,
  TrackById,
  AddFoodTrack,
  UpdateFoodTrack,
  DeleteFoodTrack
} = require('../controllers/trackController')
const { middleware } = require('../middlewares/AuthMidlleware')

router.post('/addFoodTrack', middleware, AddFoodTrack)
router.get('/mytrack/:id', middleware, TrackById)
router.get('/mytrack/:id/:date', middleware, TrackByDate)
router.put('/mytrack/:trackId', middleware, UpdateFoodTrack)
router.delete('/mytrack/:trackId', middleware, DeleteFoodTrack)

module.exports = router
