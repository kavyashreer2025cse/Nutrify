import { useEffect, useMemo, useState } from 'react'
import { Calendar, PlusCircle, Flame, Utensils, Pencil, Trash2, Check, X } from 'lucide-react'
import { useUserNutritionData } from '../hooks/useUserNutritionData'
import { PageTransition, Reveal } from '../components/Reveal'
import CelebrationBurst from '../components/CelebrationBurst'
import LoadingScreen from '../components/LoadingScreen'
import { FALLBACK_FOOD_SVG, scaleFoodNutrients } from '../utils/nutrition'
import { useToast } from '../context/ToastContext'
import './UserDashboard.css'

export default function FoodTrackerPage() {
  const toast = useToast()
  const {
    foods,
    dayTracks,
    selectedDate,
    changeDate,
    loading,
    dayLoading,
    analytics,
    dayTotals,
    calorieTarget,
    logMeal,
    updateMeal,
    deleteMeal,
    celebrating
  } = useUserNutritionData()

  const [selectedFoodId, setSelectedFoodId] = useState('')
  const [quantity, setQuantity] = useState(100)
  const [submitting, setSubmitting] = useState(false)
  const [editingTrackId, setEditingTrackId] = useState(null)
  const [editQty, setEditQty] = useState('')
  const [busyTrackId, setBusyTrackId] = useState(null)

  useEffect(() => {
    if (!selectedFoodId && foods.length > 0) {
      setSelectedFoodId(foods[0]._id)
      setQuantity(Number(foods[0].servingSize) || 100)
    }
  }, [foods, selectedFoodId])

  const activeFood = useMemo(
    () => foods.find((f) => f._id === selectedFoodId) || null,
    [foods, selectedFoodId]
  )

  const handleFoodChange = (id) => {
    setSelectedFoodId(id)
    const found = foods.find((f) => f._id === id)
    if (found) setQuantity(Number(found.servingSize) || 100)
  }

  const handleQuickAdd = async (e) => {
    e.preventDefault()
    if (!activeFood) {
      toast.error('Please select a dish to log.')
      return
    }
    const qty = Number(quantity)
    if (!Number.isFinite(qty) || qty <= 0) {
      toast.error('Enter a positive serving quantity.')
      return
    }
    try {
      setSubmitting(true)
      await logMeal({ food: activeFood, quantity: qty, date: selectedDate })
    } catch (err) {
      toast.error(err.message || 'Unable to log meal.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSaveEdit = async (trackId) => {
    const qty = Number(editQty)
    if (!Number.isFinite(qty) || qty <= 0) {
      toast.error('Quantity must be greater than 0.')
      return
    }
    try {
      setBusyTrackId(trackId)
      await updateMeal(trackId, { quantity: qty })
      setEditingTrackId(null)
    } catch (err) {
      toast.error(err.message || 'Could not update meal entry.')
    } finally {
      setBusyTrackId(null)
    }
  }

  const handleDeleteEntry = async (trackId) => {
    try {
      setBusyTrackId(trackId)
      await deleteMeal(trackId)
    } catch (err) {
      toast.error(err.message || 'Could not remove meal entry.')
    } finally {
      setBusyTrackId(null)
    }
  }

  if (loading) {
    return <LoadingScreen label="Loading your daily food tracker..." />
  }

  const previewScaled = activeFood ? scaleFoodNutrients(activeFood, quantity) : null

  return (
    <PageTransition className="user-page">
      <CelebrationBurst active={celebrating} />

      <div className="container">
        <div className="section-header-row">
          <div>
            <span className="eyebrow">Daily Food Journal</span>
            <h1 className="display-title" style={{ fontSize: 'clamp(1.85rem, 3vw, 2.45rem)', marginTop: 6 }}>
              Track Your Daily Nutrition
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Calendar size={16} style={{ color: 'var(--gold-light)' }} />
            <input
              type="date"
              className="form-input"
              value={selectedDate}
              onChange={(e) => changeDate(e.target.value)}
              style={{ width: 'auto' }}
              aria-label="Filter tracked meals by date"
            />
          </div>
        </div>

        <div className="dash-main-grid">
          {/* QUICK LOG FORM */}
          <Reveal className="luxury-frame dash-panel">
            <div className="panel-head">
              <div>
                <span className="eyebrow">Add To Log</span>
                <h2 className="display-title" style={{ fontSize: '1.4rem', marginTop: 4 }}>
                  Log a Meal for {selectedDate}
                </h2>
              </div>
            </div>

            {foods.length === 0 ? (
              <div className="empty-state" style={{ padding: 26 }}>
                <p>No dishes exist in the database yet. Ask an Admin to add recipes first.</p>
              </div>
            ) : (
              <form onSubmit={handleQuickAdd} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="tracker-food-select">Select Dish</label>
                  <select
                    id="tracker-food-select"
                    className="form-select"
                    value={selectedFoodId}
                    onChange={(e) => handleFoodChange(e.target.value)}
                  >
                    {foods.map((f) => (
                      <option key={f._id} value={f._id}>
                        {f.name} ({f.calories} kcal / {f.servingSize}
                        {f.servingUnit})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="tracker-qty-input">
                    Quantity ({activeFood?.servingUnit || 'g'})
                  </label>
                  <input
                    id="tracker-qty-input"
                    type="number"
                    min="1"
                    step="any"
                    className="form-input"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>

                {previewScaled && (
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 12,
                      background: 'rgba(10,7,5,0.72)',
                      border: '1px solid var(--gold-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10,
                      fontSize: '0.85rem'
                    }}
                  >
                    <span style={{ color: 'var(--gold-light)', fontWeight: 700 }}>
                      <Flame size={14} style={{ display: 'inline', marginRight: 4 }} />
                      {previewScaled.calories} kcal
                    </span>
                    <span>Protein: {previewScaled.protein}g</span>
                    <span>Carbs: {previewScaled.carbs}g</span>
                    <span>Fats: {previewScaled.fats}g</span>
                  </div>
                )}

                <button type="submit" className="btn btn-gold" disabled={submitting}>
                  <PlusCircle size={17} />
                  {submitting ? 'Adding to Tracker...' : 'Log Meal Entry'}
                </button>
              </form>
            )}
          </Reveal>

          {/* 13-NUTRIENT DAILY TOTALS */}
          <Reveal delay={0.08} className="luxury-frame dash-panel">
            <div className="panel-head">
              <div>
                <span className="eyebrow">Total Consumed</span>
                <h2 className="display-title" style={{ fontSize: '1.4rem', marginTop: 4 }}>
                  All 13 Daily Nutrients
                </h2>
              </div>
              <span className="badge badge-gold">
                {Math.round(dayTotals.calories)} / {calorieTarget} kcal
              </span>
            </div>

            <div className="nutrient-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {[
                ['Calories', `${dayTotals.calories} kcal`],
                ['Protein', `${dayTotals.protein} g`],
                ['Carbs', `${dayTotals.carbs} g`],
                ['Fats', `${dayTotals.fats} g`],
                ['Fiber', `${dayTotals.fiber} g`],
                ['Sugar', `${dayTotals.sugar} g`],
                ['Sat. Fat', `${dayTotals.saturatedFat} g`],
                ['Cholesterol', `${dayTotals.cholesterol} mg`],
                ['Sodium', `${dayTotals.sodium} mg`],
                ['Potassium', `${dayTotals.potassium} mg`],
                ['Vitamin C', `${dayTotals.vitaminC} mg`],
                ['Calcium', `${dayTotals.calcium} mg`],
                ['Iron', `${dayTotals.iron} mg`]
              ].map(([label, val]) => (
                <div key={label} className="nutrient-tile">
                  <span>{label}</span>
                  <strong>{val}</strong>
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        {/* LOGGED ITEMS FOR DATE */}
        <Reveal className="luxury-frame dash-panel">
          <div className="panel-head">
            <div>
              <span className="eyebrow">Recorded Intake</span>
              <h2 className="display-title" style={{ fontSize: '1.45rem', marginTop: 4 }}>
                Meals Logged on {selectedDate} ({dayTracks.length})
              </h2>
            </div>
          </div>

          {dayLoading ? (
            <div className="skeleton" style={{ height: 140 }} />
          ) : dayTracks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <Utensils size={24} />
              </div>
              <h3>No Meals Logged For This Date</h3>
              <p>Use the meal logger above or explore recipes to add entries for {selectedDate}.</p>
            </div>
          ) : (
            <div className="tracker-log-list">
              {dayTracks.map((entry) => {
                const food = typeof entry.foodId === 'object' ? entry.foodId : analytics.foodsById[entry.foodId]
                if (!food) return null
                const scaled = scaleFoodNutrients(food, entry.quantity)
                const isEditing = editingTrackId === entry._id
                const isBusy = busyTrackId === entry._id

                return (
                  <div key={entry._id} className="tracker-entry-row">
                    <img
                      src={food.image || FALLBACK_FOOD_SVG}
                      alt={food.name}
                      className="tracker-entry-thumb"
                      onError={(e) => {
                        e.currentTarget.onerror = null
                        e.currentTarget.src = FALLBACK_FOOD_SVG
                      }}
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '1rem' }}>{food.name}</strong>
                        <span className="badge badge-gold">{food.category}</span>
                      </div>
                      {isEditing ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                          <input
                            type="number"
                            min="1"
                            step="any"
                            className="form-input"
                            style={{ width: 110, padding: '6px 10px', fontSize: '0.84rem' }}
                            value={editQty}
                            onChange={(e) => setEditQty(e.target.value)}
                            aria-label="Edit meal quantity"
                          />
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {food.servingUnit || 'g'}
                          </span>
                          <button
                            type="button"
                            className="btn btn-gold btn-sm"
                            disabled={isBusy}
                            onClick={() => handleSaveEdit(entry._id)}
                            aria-label="Save meal quantity"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={isBusy}
                            onClick={() => setEditingTrackId(null)}
                            aria-label="Cancel meal edit"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          Serving: {entry.quantity} {food.servingUnit || 'g'} • Protein {scaled.protein}g • Carbs{' '}
                          {scaled.carbs}g • Fats {scaled.fats}g • Fiber {scaled.fiber}g
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <span className="food-cal-pill">{scaled.calories} kcal</span>
                      {!isEditing && (
                        <>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={isBusy}
                            onClick={() => {
                              setEditingTrackId(entry._id)
                              setEditQty(String(entry.quantity))
                            }}
                            aria-label={`Edit ${food.name} quantity`}
                            title="Edit quantity"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-crimson btn-sm"
                            disabled={isBusy}
                            onClick={() => handleDeleteEntry(entry._id)}
                            aria-label={`Remove ${food.name}`}
                            title="Remove meal entry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Reveal>
      </div>
    </PageTransition>
  )
}
