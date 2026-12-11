const trackModel = require('../models/trackSchema')
const foodModel = require('../models/foodSchema')

function formatBackendDate(input) {
  if (!input) {
    const now = new Date()
    return `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`
  }

  const str = String(input).trim()

  const slashMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (slashMatch) {
    const [, day, month, year] = slashMatch
    return `${Number(day)}/${Number(month)}/${year}`
  }

  const ymdMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (ymdMatch) {
    const [, year, month, day] = ymdMatch
    return `${Number(day)}/${Number(month)}/${year}`
  }

  const parsed = new Date(str)
  if (Number.isNaN(parsed.getTime())) return null
  return `${parsed.getDate()}/${parsed.getMonth() + 1}/${parsed.getFullYear()}`
}

const AddFoodTrack = async (req, res) => {
  const userData = { ...req.body }
  try {
    if (req.user && req.user.role !== 'admin') {
      if (userData.userId && String(userData.userId) !== String(req.user.id)) {
        return res.status(403).send({ message: 'Forbidden: cannot log meals for another user' })
      }
      userData.userId = req.user.id
    } else if (!userData.userId && req.user) {
      userData.userId = req.user.id
    }

    const qty = Number(userData.quantity)
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).send({ message: 'Quantity must be a positive number' })
    }
    userData.quantity = qty

    const normalizedDate = formatBackendDate(userData.date)
    if (!normalizedDate) {
      return res.status(400).send({ message: 'Invalid date format' })
    }
    userData.date = normalizedDate

    const foodExists = await foodModel.findById(userData.foodId)
    if (!foodExists) {
      return res.status(404).send({ message: 'Selected dish was not found' })
    }

    const data = await trackModel.create(userData)
    const populated = await trackModel
      .findById(data._id)
      .populate('userId', '-password')
      .populate('foodId')

    return res.status(201).send({
      message: 'Food item Added Successfully',
      track: populated || data
    })
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).send({ message: err.message || 'Invalid food tracking payload' })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const TrackById = async (req, res) => {
  const userId = req.params.id
  try {
    if (req.user && req.user.role !== 'admin' && String(req.user.id) !== String(userId)) {
      return res.status(403).send({ message: 'Forbidden: cannot view another user track' })
    }
    const data = await trackModel.find({ userId })
    return res.status(200).send(data)
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).send({ message: 'Invalid user ID' })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const TrackByDate = async (req, res) => {
  const id = req.params.id
  const stringDate = formatBackendDate(req.params.date)
  if (!stringDate) {
    return res.status(400).send({ message: 'Invalid date format' })
  }

  try {
    if (req.user && req.user.role !== 'admin' && String(req.user.id) !== String(id)) {
      return res.status(403).send({ message: 'Forbidden: cannot view another user track' })
    }
    const data = await trackModel
      .find({ userId: id, date: stringDate })
      .populate('userId', '-password')
      .populate('foodId')
    return res.status(200).send(data)
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).send({ message: 'Invalid user ID' })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const UpdateFoodTrack = async (req, res) => {
  const { trackId } = req.params
  try {
    const existing = await trackModel.findById(trackId)
    if (!existing) {
      return res.status(404).send({ message: 'Tracked meal entry not found' })
    }
    if (req.user.role !== 'admin' && String(existing.userId) !== String(req.user.id)) {
      return res.status(403).send({ message: 'Forbidden: cannot edit another user meal entry' })
    }

    if (req.body.quantity !== undefined) {
      const qty = Number(req.body.quantity)
      if (!Number.isFinite(qty) || qty <= 0) {
        return res.status(400).send({ message: 'Quantity must be a positive number' })
      }
      existing.quantity = qty
    }

    if (req.body.date !== undefined) {
      const formatted = formatBackendDate(req.body.date)
      if (!formatted) {
        return res.status(400).send({ message: 'Invalid date format' })
      }
      existing.date = formatted
    }

    await existing.save()
    const populated = await trackModel
      .findById(existing._id)
      .populate('userId', '-password')
      .populate('foodId')

    return res.status(200).send({
      message: 'Meal entry updated successfully',
      track: populated || existing
    })
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).send({ message: 'Invalid meal entry ID or data' })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const DeleteFoodTrack = async (req, res) => {
  const { trackId } = req.params
  try {
    const existing = await trackModel.findById(trackId)
    if (!existing) {
      return res.status(404).send({ message: 'Tracked meal entry not found' })
    }
    if (req.user.role !== 'admin' && String(existing.userId) !== String(req.user.id)) {
      return res.status(403).send({ message: 'Forbidden: cannot delete another user meal entry' })
    }

    await trackModel.findByIdAndDelete(trackId)
    return res.status(200).send({ message: 'Meal entry removed successfully' })
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).send({ message: 'Invalid meal entry ID' })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

module.exports = { TrackByDate, TrackById, AddFoodTrack, UpdateFoodTrack, DeleteFoodTrack }
