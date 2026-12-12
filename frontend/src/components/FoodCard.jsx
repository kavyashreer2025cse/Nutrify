import { motion } from 'framer-motion'
import { Flame, Heart, Plus, Eye, Award, Pencil, Trash2 } from 'lucide-react'
import { FALLBACK_FOOD_SVG } from '../utils/nutrition'
import './FoodCard.css'

export default function FoodCard({
  food,
  badgeLabel,
  isFavorite = false,
  onToggleFavorite,
  onViewRecipe,
  onQuickLog,
  onEdit,
  onDelete,
  showLogAction = true,
  index = 0
}) {
  if (!food) return null

  const isVeg = food.foodType === 'Vegetarian'

  return (
    <motion.article
      className="food-card"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.03, 0.18), ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="food-card-media" onClick={() => onViewRecipe?.(food)}>
        <img
          src={food.image || FALLBACK_FOOD_SVG}
          alt={food.name}
          className="food-card-img"
          decoding="async"
          onError={(e) => {
            e.currentTarget.onerror = null
            e.currentTarget.src = FALLBACK_FOOD_SVG
          }}
        />
        <div className="food-card-scrim" />

        <div className="food-card-top-badges">
          {badgeLabel ? (
            <span className="food-ribbon">
              <Award size={12} />
              {badgeLabel}
            </span>
          ) : (
            <span className={`badge ${isVeg ? 'badge-veg' : 'badge-nonveg'}`}>
              {isVeg ? 'Veg' : 'Non-Veg'}
            </span>
          )}

          {onToggleFavorite && (
            <button
              type="button"
              className={`food-fav-btn ${isFavorite ? 'is-favorite' : ''}`}
              onClick={(e) => {
                e.stopPropagation()
                onToggleFavorite(food)
              }}
              aria-label={isFavorite ? `Remove ${food.name} from favorites` : `Save ${food.name} to favorites`}
            >
              <Heart size={15} fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>

        <div className="food-card-bottom-meta">
          <span className="food-cal-pill">
            <Flame size={13} />
            {food.calories} kcal
          </span>
          {badgeLabel && (
            <span className={`badge ${isVeg ? 'badge-veg' : 'badge-nonveg'}`}>
              {isVeg ? 'Veg' : 'Non-Veg'}
            </span>
          )}
        </div>
      </div>

      <div className="food-card-body">
        <span className="food-card-cat">{food.category || 'Culinary Selection'}</span>
        <h3 className="food-card-title" onClick={() => onViewRecipe?.(food)}>
          {food.name}
        </h3>
        <div className="food-card-serving">
          Per {food.servingSize || 100} {food.servingUnit || 'g'} serving • Fiber {food.fiber}g
        </div>

        <div className="food-macro-row">
          <div className="food-macro-cell">
            <strong>{food.protein}g</strong>
            <span>Protein</span>
          </div>
          <div className="food-macro-cell">
            <strong>{food.carbs}g</strong>
            <span>Carbs</span>
          </div>
          <div className="food-macro-cell">
            <strong>{food.fats}g</strong>
            <span>Fats</span>
          </div>
        </div>

        <div className="food-card-actions">
          <button
            type="button"
            className="btn btn-outline-gold btn-sm"
            style={{ flex: 1 }}
            onClick={() => onViewRecipe?.(food)}
          >
            <Eye size={14} />
            View Macros
          </button>
          {showLogAction && onQuickLog && (
            <button
              type="button"
              className="btn btn-gold btn-sm"
              style={{ flex: 1 }}
              onClick={() => onQuickLog(food)}
            >
              <Plus size={14} />
              Log Meal
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onEdit(food)}
              aria-label={`Edit ${food.name}`}
              title={`Edit ${food.name}`}
            >
              <Pencil size={14} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              className="btn btn-crimson btn-sm"
              onClick={() => onDelete(food)}
              aria-label={`Delete ${food.name}`}
              title={`Delete ${food.name}`}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>
    </motion.article>
  )
}
