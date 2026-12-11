const foodModel = require('../models/foodSchema')
const trackModel = require('../models/trackSchema')

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const Food = async (req, res) => {
  try {
    const data = await foodModel.find()
    return res.status(200).send(data)
  } catch (err) {
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const Search = async (req, res) => {
  const userFood = escapeRegex(req.params.name)
  try {
    const data = await foodModel.find({ name: { $regex: userFood, $options: 'i' } })
    return res.status(200).send(data)
  } catch (err) {
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const AddNewFood = async (req, res) => {
  try {
    const dish = req.body
    const data = await foodModel.create(dish)
    if (data) {
      return res.status(201).send({ message: 'Dishes Added Successfully', dish: data })
    }
    return res.status(400).send({ message: 'Not added Try again' })
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstMsg = Object.values(err.errors)[0]?.message || 'Invalid dish data'
      return res.status(400).send({ message: firstMsg })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const UpdateFood = async (req, res) => {
  const { id } = req.params
  try {
    const updated = await foodModel.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    })
    if (!updated) {
      return res.status(404).send({ message: 'Dish not found' })
    }
    return res.status(200).send({ message: 'Dish updated successfully', dish: updated })
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      const firstMsg = err.errors
        ? Object.values(err.errors)[0]?.message || 'Invalid dish data'
        : 'Invalid dish ID or data'
      return res.status(400).send({ message: firstMsg })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

const DeleteFood = async (req, res) => {
  const { id } = req.params
  try {
    const deleted = await foodModel.findByIdAndDelete(id)
    if (!deleted) {
      return res.status(404).send({ message: 'Dish not found' })
    }
    await trackModel.deleteMany({ foodId: id })
    return res.status(200).send({ message: 'Dish deleted successfully' })
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).send({ message: 'Invalid dish ID' })
    }
    console.log(err)
    return res.status(500).send({ message: 'Server Failed To Run' })
  }
}

module.exports = { Food, AddNewFood, Search, UpdateFood, DeleteFood }
