import { normalizeBackendDateToYmd, toInputDateString } from '../services/api'

export const FALLBACK_FOOD_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" fill="none">
    <defs>
      <radialGradient id="bg" cx="50%" cy="45%" r="65%">
        <stop offset="0%" stop-color="#2c1e13"/>
        <stop offset="100%" stop-color="#0f0b08"/>
      </radialGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f2d492"/>
        <stop offset="100%" stop-color="#b88435"/>
      </linearGradient>
    </defs>
    <rect width="600" height="420" fill="url(#bg)"/>
    <circle cx="300" cy="210" r="118" stroke="url(#gold)" stroke-opacity="0.45" stroke-width="2" fill="#18120d"/>
    <circle cx="300" cy="210" r="90" stroke="url(#gold)" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="6 6"/>
    <path d="M262 175v70M272 175v70M267 175v35c0 8-5 12-5 12" stroke="url(#gold)" stroke-width="3" stroke-linecap="round"/>
    <path d="M332 175c0 22-8 30-8 44v26" stroke="url(#gold)" stroke-width="3" stroke-linecap="round"/>
    <text x="300" y="362" text-anchor="middle" fill="#d8a858" font-family="Georgia, serif" font-size="18" letter-spacing="4">NUTRIFY CULINARY</text>
  </svg>`
)}`

export const NUTRIENT_KEYS = [
  'calories',
  'protein',
  'carbs',
  'fats',
  'fiber',
  'sugar',
  'saturatedFat',
  'cholesterol',
  'sodium',
  'potassium',
  'vitaminC',
  'calcium',
  'iron'
]

export function createEmptyNutrients() {
  return NUTRIENT_KEYS.reduce((acc, k) => {
    acc[k] = 0
    return acc
  }, {})
}

export function scaleFoodNutrients(food, quantity) {
  if (!food) return createEmptyNutrients()
  const baseServing = Number(food.servingSize) > 0 ? Number(food.servingSize) : 100
  const qty = Number(quantity) > 0 ? Number(quantity) : 0
  const factor = qty / baseServing

  return NUTRIENT_KEYS.reduce((acc, key) => {
    acc[key] = Number(((Number(food[key]) || 0) * factor).toFixed(1))
    return acc
  }, {})
}

export function sumTrackNutrients(tracks, foodsById = {}) {
  const totals = createEmptyNutrients()
  if (!Array.isArray(tracks)) return totals

  for (const entry of tracks) {
    const food =
      entry.foodId && typeof entry.foodId === 'object'
        ? entry.foodId
        : foodsById[entry.foodId]
    if (!food) continue
    const scaled = scaleFoodNutrients(food, entry.quantity)
    for (const key of NUTRIENT_KEYS) {
      totals[key] = Number((totals[key] + scaled[key]).toFixed(1))
    }
  }
  return totals
}

export function estimateDailyCalorieTarget(user) {
  if (!user || !user.weight || !user.height || !user.age) return 2000
  // Mifflin-St Jeor neutral midpoint with light-moderate activity multiplier (1.375)
  const bmr = 10 * Number(user.weight) + 6.25 * Number(user.height) - 5 * Number(user.age) - 78
  return Math.max(1200, Math.min(3600, Math.round(bmr * 1.375)))
}

export function computeBmi(user) {
  if (!user || !user.weight || !user.height || Number(user.height) <= 0) return null
  const heightM = Number(user.height) / 100
  const bmi = Number(user.weight) / (heightM * heightM)
  if (!Number.isFinite(bmi)) return null
  const rounded = Number(bmi.toFixed(1))
  let status = 'Optimal'
  if (rounded < 18.5) status = 'Underweight'
  else if (rounded >= 25 && rounded < 30) status = 'Overweight'
  else if (rounded >= 30) status = 'Elevated'
  return { value: rounded, status }
}

/**
 * Computes deterministic Recipe of the Day from real catalog items.
 */
export function pickRecipeOfTheDay(foods) {
  if (!Array.isArray(foods) || foods.length === 0) return null
  const today = new Date()
  const seed = today.getFullYear() * 1000 + (today.getMonth() + 1) * 40 + today.getDate()
  return foods[seed % foods.length]
}

/**
 * Computes real weekly intake series & logging streak from GET /mytrack/:id + GET /foods.
 */
export function computeTrackingAnalytics(historyTracks, foods, calorieTarget = 2000) {
  const foodsById = {}
  for (const f of foods || []) {
    foodsById[f._id] = f
  }

  const byDateMap = {}
  for (const track of historyTracks || []) {
    const ymd = normalizeBackendDateToYmd(track.date)
    if (!ymd) continue
    if (!byDateMap[ymd]) byDateMap[ymd] = []
    byDateMap[ymd].push(track)
  }

  // Build last 7 calendar days including today
  const today = new Date()
  const weeklyDays = []
  let activeWeekDays = 0
  let goalsMetWeek = 0

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today)
    d.setDate(today.getDate() - offset)
    const ymd = toInputDateString(d)
    const entries = byDateMap[ymd] || []
    const totals = sumTrackNutrients(entries, foodsById)
    if (entries.length > 0) activeWeekDays++
    if (totals.calories >= calorieTarget * 0.75 && totals.calories <= calorieTarget * 1.15) {
      goalsMetWeek++
    }
    weeklyDays.push({
      ymd,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dateLabel: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      entriesCount: entries.length,
      calories: Math.round(totals.calories),
      protein: Math.round(totals.protein),
      carbs: Math.round(totals.carbs),
      fats: Math.round(totals.fats)
    })
  }

  // Consecutive streak ending today or yesterday
  let streak = 0
  const todayYmd = toInputDateString(today)
  const startOffset = byDateMap[todayYmd] && byDateMap[todayYmd].length > 0 ? 0 : 1
  for (let i = startOffset; i < 365; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const ymd = toInputDateString(d)
    if (byDateMap[ymd] && byDateMap[ymd].length > 0) {
      streak++
    } else {
      break
    }
  }

  // Count distinct dishes explored via tracking
  const distinctDishIds = new Set(
    (historyTracks || []).map((t) => (typeof t.foodId === 'object' ? t.foodId?._id : t.foodId)).filter(Boolean)
  )

  return {
    foodsById,
    byDateMap,
    weeklyDays,
    activeWeekDays,
    goalsMetWeek,
    streak,
    totalMealsLogged: (historyTracks || []).length,
    distinctDishesLogged: distinctDishIds.size
  }
}

export function buildRealAchievements({ totalMealsLogged, streak, distinctDishesLogged, favoritesCount, todayTotals, calorieTarget, proteinTarget }) {
  return [
    {
      id: 'first-meal',
      title: 'First Plate Logged',
      description: 'Log your first nutritious meal in the tracker.',
      unlocked: totalMealsLogged >= 1,
      progress: Math.min(1, totalMealsLogged),
      target: 1
    },
    {
      id: 'streak-3',
      title: '3-Day Consistency',
      description: 'Track meals on 3 consecutive days.',
      unlocked: streak >= 3,
      progress: Math.min(3, streak),
      target: 3
    },
    {
      id: 'culinary-explorer',
      title: 'Culinary Explorer',
      description: 'Log 5 different dishes from the catalog.',
      unlocked: distinctDishesLogged >= 5,
      progress: Math.min(5, distinctDishesLogged),
      target: 5
    },
    {
      id: 'protein-pro',
      title: 'Protein Target Hit',
      description: `Reach ${proteinTarget}g protein in a single day.`,
      unlocked: (todayTotals?.protein || 0) >= proteinTarget,
      progress: Math.min(proteinTarget, Math.round(todayTotals?.protein || 0)),
      target: proteinTarget
    },
    {
      id: 'curator',
      title: 'Curated Palate',
      description: 'Save 3 favorite recipes to your collection.',
      unlocked: favoritesCount >= 3,
      progress: Math.min(3, favoritesCount),
      target: 3
    },
    {
      id: 'calorie-balance',
      title: 'Daily Balance Achieved',
      description: `Reach at least 80% of your ${calorieTarget} kcal target today.`,
      unlocked: (todayTotals?.calories || 0) >= calorieTarget * 0.8,
      progress: Math.min(Math.round(calorieTarget * 0.8), Math.round(todayTotals?.calories || 0)),
      target: Math.round(calorieTarget * 0.8)
    }
  ]
}
