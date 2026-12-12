import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Heart, Flame, Calendar, PlusCircle, Sparkles } from 'lucide-react'
import { FALLBACK_FOOD_SVG, scaleFoodNutrients } from '../utils/nutrition'
import { toInputDateString } from '../services/api'
import './RecipeDetailModal.css'

export default function RecipeDetailModal({
  food,
  isOpen,
  onClose,
  isFavorite = false,
  onToggleFavorite,
  onLogMeal,
  defaultDate,
  canLog = true
}) {
  const [quantity, setQuantity] = useState(100)
  const [date, setDate] = useState(defaultDate || toInputDateString(new Date()))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (food) {
      setQuantity(Number(food.servingSize) > 0 ? Number(food.servingSize) : 100)
      setDate(defaultDate || toInputDateString(new Date()))
      setError('')
    }
  }, [food, defaultDate])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && isOpen) onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  if (!food) return null

  const baseServing = Number(food.servingSize) > 0 ? Number(food.servingSize) : 100
  const scaled = scaleFoodNutrients(food, quantity)
  const isVeg = food.foodType === 'Vegetarian'

  const handleLogSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const numericQty = Number(quantity)
    if (!Number.isFinite(numericQty) || numericQty <= 0) {
      setError('Please enter a valid positive serving quantity.')
      return
    }
    if (!date) {
      setError('Please select a date.')
      return
    }
    try {
      setSubmitting(true)
      await onLogMeal({ food, quantity: numericQty, date })
      onClose?.()
    } catch (err) {
      setError(err.message || 'Unable to log this meal right now.')
    } finally {
      setSubmitting(false)
    }
  }

  const nutrientList = [
    { label: 'Calories', val: `${scaled.calories} kcal`, highlight: true },
    { label: 'Protein', val: `${scaled.protein} g` },
    { label: 'Carbohydrates', val: `${scaled.carbs} g` },
    { label: 'Total Fats', val: `${scaled.fats} g` },
    { label: 'Dietary Fiber', val: `${scaled.fiber} g` },
    { label: 'Natural Sugar', val: `${scaled.sugar} g` },
    { label: 'Saturated Fat', val: `${scaled.saturatedFat} g` },
    { label: 'Cholesterol', val: `${scaled.cholesterol} mg` },
    { label: 'Sodium', val: `${scaled.sodium} mg` },
    { label: 'Potassium', val: `${scaled.potassium} mg` },
    { label: 'Vitamin C', val: `${scaled.vitaminC} mg` },
    { label: 'Calcium', val: `${scaled.calcium} mg` },
    { label: 'Iron', val: `${scaled.iron} mg` }
  ]

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="recipe-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="recipe-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="recipe-modal-title"
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="recipe-modal-close"
              onClick={onClose}
              aria-label="Close recipe details"
            >
              <X size={18} />
            </button>

            <div className="recipe-modal-hero">
              <div className="recipe-modal-img-wrap">
                <img
                  src={food.image || FALLBACK_FOOD_SVG}
                  alt={food.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = FALLBACK_FOOD_SVG
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                  <span className="badge badge-gold">{food.category || 'Culinary Selection'}</span>
                  <span className={`badge ${isVeg ? 'badge-veg' : 'badge-nonveg'}`}>
                    {food.foodType}
                  </span>
                </div>

                <h2 id="recipe-modal-title" className="display-title" style={{ fontSize: '1.9rem' }}>
                  {food.name}
                </h2>

                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  Reference nutrition profile is calibrated per{' '}
                  <strong style={{ color: 'var(--gold-light)' }}>
                    {baseServing} {food.servingUnit || 'g'}
                  </strong>
                  . Adjust your portion below to preview live macro &amp; micronutrient scaling.
                </p>

                <div>
                  <span className="eyebrow" style={{ fontSize: '0.68rem' }}>
                    <Sparkles size={12} /> Quick Portion Presets
                  </span>
                  <div className="portion-pills">
                    {[0.5, 1, 1.5, 2].map((mult) => {
                      const val = Math.round(baseServing * mult * 10) / 10
                      return (
                        <button
                          key={mult}
                          type="button"
                          className={`portion-pill ${Number(quantity) === val ? 'active' : ''}`}
                          onClick={() => setQuantity(val)}
                        >
                          {mult}× ({val} {food.servingUnit || 'g'})
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span className="food-cal-pill" style={{ padding: '7px 14px', fontSize: '0.9rem' }}>
                    <Flame size={15} />
                    {scaled.calories} kcal for {quantity || 0} {food.servingUnit || 'g'}
                  </span>

                  {onToggleFavorite && (
                    <button
                      type="button"
                      className="btn btn-outline-gold btn-sm"
                      onClick={() => onToggleFavorite(food)}
                    >
                      <Heart size={14} fill={isFavorite ? 'currentColor' : 'none'} />
                      {isFavorite ? 'Saved in Favorites' : 'Save to Favorites'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="recipe-modal-body">
              <div>
                <h3 className="display-title" style={{ fontSize: '1.22rem', marginBottom: 14 }}>
                  Complete 13-Nutrient Breakdown
                </h3>
                <div className="nutrient-grid">
                  {nutrientList.map((item) => (
                    <div
                      key={item.label}
                      className="nutrient-tile"
                      style={
                        item.highlight
                          ? { borderColor: 'var(--gold-border-strong)', background: 'rgba(216, 168, 88, 0.1)' }
                          : undefined
                      }
                    >
                      <span>{item.label}</span>
                      <strong style={item.highlight ? { color: 'var(--gold-light)' } : undefined}>
                        {item.val}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>

              {canLog && onLogMeal && (
                <form className="log-bar" onSubmit={handleLogSubmit}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="modal-qty-input">
                      Quantity ({food.servingUnit || 'g'})
                    </label>
                    <input
                      id="modal-qty-input"
                      type="number"
                      min="1"
                      step="any"
                      className="form-input"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="modal-date-input">
                      <Calendar size={13} style={{ display: 'inline', marginRight: 5 }} />
                      Meal Date
                    </label>
                    <input
                      id="modal-date-input"
                      type="date"
                      className="form-input"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </div>

                  <button type="submit" className="btn btn-gold" disabled={submitting}>
                    <PlusCircle size={17} />
                    {submitting ? 'Logging...' : 'Add to My Track'}
                  </button>

                  {error && (
                    <p className="form-error" style={{ gridColumn: '1 / -1' }}>
                      {error}
                    </p>
                  )}
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
