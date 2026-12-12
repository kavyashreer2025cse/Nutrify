import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Flame,
  Sparkles,
  Award,
  TrendingUp,
  ArrowRight,
  Calendar,
  Heart,
  Compass,
  Clock,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  Trash2
} from 'lucide-react'
import { useUserNutritionData } from '../hooks/useUserNutritionData'
import { PageTransition, Reveal } from '../components/Reveal'
import AnimatedCounter from '../components/AnimatedCounter'
import FoodCard from '../components/FoodCard'
import RecipeDetailModal from '../components/RecipeDetailModal'
import CelebrationBurst from '../components/CelebrationBurst'
import LoadingScreen from '../components/LoadingScreen'
import { computeBmi, FALLBACK_FOOD_SVG, scaleFoodNutrients } from '../utils/nutrition'
import './UserDashboard.css'

function getGreeting() {
  const hr = new Date().getHours()
  if (hr < 12) return 'Good Morning'
  if (hr < 17) return 'Good Afternoon'
  return 'Good Evening'
}

export default function UserDashboard() {
  const {
    user,
    foods,
    dayTracks,
    selectedDate,
    changeDate,
    loading,
    dayLoading,
    error,
    reload,
    analytics,
    dayTotals,
    recipeOfTheDay,
    achievements,
    favorites,
    recentlyViewed,
    calorieTarget,
    proteinTarget,
    carbsTarget,
    fatsTarget,
    weeklyDaysGoal,
    logMeal,
    deleteMeal,
    handleToggleFavorite,
    recordRecentlyViewed,
    celebrating
  } = useUserNutritionData()

  const [activeFood, setActiveFood] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState('All')

  const categories = useMemo(() => {
    const counts = { All: foods.length }
    for (const f of foods) {
      const cat = f.category || 'Other'
      counts[cat] = (counts[cat] || 0) + 1
    }
    return counts
  }, [foods])

  const filteredExplore = useMemo(() => {
    const base =
      selectedCategory === 'All'
        ? foods
        : foods.filter((f) => (f.category || 'Other') === selectedCategory)
    return base.slice(0, 8)
  }, [foods, selectedCategory])

  // Real recommendation: foods fitting remaining daily calorie budget or high-protein picks
  const recommendedFoods = useMemo(() => {
    if (!foods.length) return []
    const remainingCalories = Math.max(200, calorieTarget - dayTotals.calories)
    const proteinNeed = Math.max(0, proteinTarget - dayTotals.protein)
    return [...foods]
      .sort((a, b) => {
        const aFit = Math.abs(a.calories - Math.min(remainingCalories, 450)) - (proteinNeed > 15 ? a.protein * 4 : 0)
        const bFit = Math.abs(b.calories - Math.min(remainingCalories, 450)) - (proteinNeed > 15 ? b.protein * 4 : 0)
        return aFit - bFit
      })
      .slice(0, 4)
  }, [foods, calorieTarget, dayTotals, proteinTarget])

  const recentlyAddedFoods = useMemo(() => {
    return [...foods]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 4)
  }, [foods])

  const favoriteFoods = useMemo(
    () => favorites.map((id) => analytics.foodsById[id]).filter(Boolean),
    [favorites, analytics.foodsById]
  )

  const recentViewedFoods = useMemo(
    () => recentlyViewed.map((id) => analytics.foodsById[id]).filter(Boolean).slice(0, 4),
    [recentlyViewed, analytics.foodsById]
  )

  const openFoodModal = (food) => {
    recordRecentlyViewed(food._id)
    setActiveFood(food)
  }

  if (loading) {
    return <LoadingScreen label="Loading your culinary nutrition dashboard..." />
  }

  if (error) {
    return (
      <div className="container user-page">
        <div className="empty-state">
          <div className="empty-state-icon">
            <AlertTriangle size={26} />
          </div>
          <h3>Unable to Load Dashboard</h3>
          <p>{error}</p>
          <button type="button" className="btn btn-gold" onClick={reload}>
            Retry Connection
          </button>
        </div>
      </div>
    )
  }

  const bmi = computeBmi(user)
  const calPercent = Math.min(100, Math.round((dayTotals.calories / Math.max(1, calorieTarget)) * 100))
  const ringCircumference = 2 * Math.PI * 68
  const ringOffset = ringCircumference * (1 - calPercent / 100)
  const maxWeeklyCal = Math.max(calorieTarget, ...analytics.weeklyDays.map((d) => d.calories), 1)
  const unlockedCount = achievements.filter((a) => a.unlocked).length

  return (
    <PageTransition className="user-page">
      <CelebrationBurst active={celebrating} />

      <div className="container">
        {/* WELCOME HERO */}
        <section className="dash-welcome-hero">
          <div>
            <span className="eyebrow">
              <Sparkles size={14} />
              Personal Nutrition Studio
            </span>
            <h1 className="display-title" style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.6rem)', margin: '8px 0 8px' }}>
              {getGreeting()}, <span className="gold-text">{user?.name || 'Member'}</span>
            </h1>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 540, fontSize: '0.95rem', marginBottom: 20 }}>
              {dayTotals.calories > 0
                ? `You’ve nourished yourself with ${Math.round(dayTotals.calories)} kcal and ${dayTotals.protein}g protein on ${selectedDate}.`
                : 'Ready to nourish your day? Explore curated dishes and log your first meal below.'}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to="/explore" className="btn btn-gold btn-sm">
                <Compass size={15} />
                Explore All Recipes ({foods.length})
              </Link>
              <Link to="/tracker" className="btn btn-outline-gold btn-sm">
                <PlusCircle size={15} />
                Open Daily Tracker
              </Link>
            </div>
          </div>

          <div className="dash-quick-kpis">
            <div className="mini-kpi-tile">
              <span>Daily Streak</span>
              <strong>
                <AnimatedCounter value={analytics.streak} suffix={analytics.streak === 1 ? ' Day' : ' Days'} />
              </strong>
            </div>
            <div className="mini-kpi-tile">
              <span>Weekly Active</span>
              <strong>
                <AnimatedCounter value={analytics.activeWeekDays} suffix={` / ${weeklyDaysGoal}d`} />
              </strong>
            </div>
            <div className="mini-kpi-tile">
              <span>Meals Logged</span>
              <strong>
                <AnimatedCounter value={analytics.totalMealsLogged} />
              </strong>
            </div>
            <div className="mini-kpi-tile">
              <span>{bmi ? 'Body Mass Index' : 'Achievements'}</span>
              <strong>
                {bmi ? `${bmi.value} (${bmi.status})` : `${unlockedCount} / ${achievements.length}`}
              </strong>
            </div>
          </div>
        </section>

        {/* DAILY SUMMARY + RECIPE OF THE DAY */}
        <section className="dash-main-grid">
          <Reveal className="luxury-frame dash-panel">
            <div className="panel-head">
              <div>
                <span className="eyebrow">Daily Nutrition Summary</span>
                <h2 className="display-title" style={{ fontSize: '1.45rem', marginTop: 4 }}>
                  Macro &amp; Calorie Balance
                </h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calendar size={15} style={{ color: 'var(--gold-primary)' }} />
                <input
                  type="date"
                  className="form-input"
                  value={selectedDate}
                  onChange={(e) => changeDate(e.target.value)}
                  style={{ width: 'auto', padding: '7px 10px', fontSize: '0.84rem' }}
                  aria-label="Select date for nutrition summary"
                />
              </div>
            </div>

            {dayLoading ? (
              <div className="skeleton" style={{ height: 190 }} />
            ) : (
              <div className="calorie-ring-layout">
                <div className="calorie-ring-wrap">
                  <svg width="175" height="175" viewBox="0 0 175 175" style={{ transform: 'rotate(-90deg)' }}>
                    <defs>
                      <linearGradient id="calRingGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#f2d594" />
                        <stop offset="100%" stopColor="#c58b35" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="87.5"
                      cy="87.5"
                      r="68"
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="12"
                    />
                    <motion.circle
                      cx="87.5"
                      cy="87.5"
                      r="68"
                      fill="none"
                      stroke="url(#calRingGrad)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      initial={{ strokeDashoffset: ringCircumference }}
                      animate={{ strokeDashoffset: ringOffset }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </svg>
                  <div className="calorie-ring-center">
                    <strong>{Math.round(dayTotals.calories)}</strong>
                    <span>of {calorieTarget} kcal</span>
                  </div>
                </div>

                <div className="macro-bars">
                  {[
                    { label: 'Protein', val: dayTotals.protein, target: proteinTarget, color: '#44c085', unit: 'g' },
                    { label: 'Carbohydrates', val: dayTotals.carbs, target: carbsTarget, color: '#d8a858', unit: 'g' },
                    { label: 'Fats', val: dayTotals.fats, target: fatsTarget, color: '#e3656b', unit: 'g' },
                    { label: 'Dietary Fiber', val: dayTotals.fiber, target: 30, color: '#6db3ea', unit: 'g' }
                  ].map((m) => {
                    const pct = Math.min(100, Math.round((m.val / Math.max(1, m.target)) * 100))
                    return (
                      <div key={m.label}>
                        <div className="macro-bar-head">
                          <span style={{ color: 'var(--text-secondary)' }}>{m.label}</span>
                          <strong>
                            {m.val}
                            {m.unit}{' '}
                            <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                              / {m.target}
                              {m.unit}
                            </span>
                          </strong>
                        </div>
                        <div className="macro-track">
                          <motion.div
                            className="macro-fill"
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                            style={{ backgroundColor: m.color }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Logged meals summary strip */}
            <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid rgba(216, 168, 88, 0.14)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Logged Meals ({dayTracks.length})
                </span>
                <Link to="/tracker" style={{ fontSize: '0.82rem', color: 'var(--gold-light)' }}>
                  Full Meal Journal →
                </Link>
              </div>
              {dayTracks.length === 0 ? (
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  No meals logged for {selectedDate} yet. Pick any recipe below to log your meal!
                </p>
              ) : (
                <div className="tracker-log-list">
                  {dayTracks.slice(0, 3).map((entry) => {
                    const f = typeof entry.foodId === 'object' ? entry.foodId : analytics.foodsById[entry.foodId]
                    if (!f) return null
                    const scaled = scaleFoodNutrients(f, entry.quantity)
                    return (
                      <div key={entry._id} className="tracker-entry-row">
                        <img
                          src={f.image || FALLBACK_FOOD_SVG}
                          alt={f.name}
                          className="tracker-entry-thumb"
                          onError={(e) => {
                            e.currentTarget.onerror = null
                            e.currentTarget.src = FALLBACK_FOOD_SVG
                          }}
                        />
                        <div>
                          <strong style={{ fontSize: '0.92rem', display: 'block' }}>{f.name}</strong>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {entry.quantity} {f.servingUnit || 'g'} • P {scaled.protein}g • C {scaled.carbs}g • F {scaled.fats}g
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="food-cal-pill">{scaled.calories} kcal</span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => deleteMeal(entry._id)}
                            aria-label={`Remove ${f.name}`}
                            title="Remove meal"
                            style={{ padding: '6px 8px' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </Reveal>

          {/* RECIPE OF THE DAY */}
          <Reveal delay={0.08} className="luxury-frame dash-panel">
            <div className="panel-head">
              <div>
                <span className="eyebrow">Daily Food Inspiration</span>
                <h2 className="display-title" style={{ fontSize: '1.45rem', marginTop: 4 }}>
                  Recipe of the Day
                </h2>
              </div>
              <span className="badge badge-gold">
                <Award size={12} /> Featured
              </span>
            </div>

            {recipeOfTheDay ? (
              <div className="rotd-card">
                <div className="rotd-media">
                  <img
                    src={recipeOfTheDay.image || FALLBACK_FOOD_SVG}
                    alt={recipeOfTheDay.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null
                      e.currentTarget.src = FALLBACK_FOOD_SVG
                    }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span className="food-card-cat">{recipeOfTheDay.category || 'Signature Dish'}</span>
                  <span className={`badge ${recipeOfTheDay.foodType === 'Vegetarian' ? 'badge-veg' : 'badge-nonveg'}`}>
                    {recipeOfTheDay.foodType}
                  </span>
                </div>
                <h3 className="display-title" style={{ fontSize: '1.35rem', marginBottom: 6 }}>
                  {recipeOfTheDay.name}
                </h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                  {recipeOfTheDay.calories} kcal • {recipeOfTheDay.protein}g protein • {recipeOfTheDay.fiber}g fiber per{' '}
                  {recipeOfTheDay.servingSize} {recipeOfTheDay.servingUnit}
                </p>
                <div style={{ display: 'flex', gap: 10, marginTop: 'auto' }}>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => openFoodModal(recipeOfTheDay)}
                  >
                    <Flame size={15} />
                    Inspect &amp; Log
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-gold btn-sm"
                    onClick={() => handleToggleFavorite(recipeOfTheDay)}
                    aria-label="Favorite Recipe of the Day"
                  >
                    <Heart
                      size={15}
                      fill={favorites.includes(recipeOfTheDay._id) ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
              </div>
            ) : (
              <div className="empty-state" style={{ padding: 28 }}>
                <p>No dishes in the catalog yet. Ask an Admin to add dishes to unlock daily features.</p>
              </div>
            )}
          </Reveal>
        </section>

        {/* WEEKLY PROGRESS + ACHIEVEMENTS */}
        <section className="dash-main-grid">
          <Reveal className="luxury-frame dash-panel">
            <div className="panel-head">
              <div>
                <span className="eyebrow">
                  <TrendingUp size={13} /> 7-Day Trend
                </span>
                <h2 className="display-title" style={{ fontSize: '1.38rem', marginTop: 4 }}>
                  Weekly Progress Visualization
                </h2>
              </div>
              <span className="badge badge-gold">
                {analytics.activeWeekDays} / 7 Days Logged
              </span>
            </div>

            <div className="weekly-chart-bars">
              {analytics.weeklyDays.map((day, idx) => {
                const heightPct = day.calories > 0 ? Math.max(8, Math.round((day.calories / maxWeeklyCal) * 100)) : 4
                return (
                  <div
                    key={day.ymd}
                    className="weekly-bar-col"
                    title={`${day.dateLabel}: ${day.calories} kcal (${day.entriesCount} meals)`}
                  >
                    <span className="weekly-bar-val">{day.calories > 0 ? day.calories : '—'}</span>
                    <div className="weekly-bar-track">
                      <motion.div
                        className="weekly-bar-fill"
                        initial={{ height: 0 }}
                        whileInView={{ height: `${heightPct}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.65, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                        style={day.calories === 0 ? { opacity: 0.18 } : undefined}
                      />
                    </div>
                    <span className="weekly-bar-day">{day.label}</span>
                  </div>
                )
              })}
            </div>
          </Reveal>

          <Reveal delay={0.08} className="luxury-frame dash-panel">
            <div className="panel-head">
              <div>
                <span className="eyebrow">Real Milestones</span>
                <h2 className="display-title" style={{ fontSize: '1.38rem', marginTop: 4 }}>
                  Achievements &amp; Goals ({unlockedCount}/{achievements.length})
                </h2>
              </div>
            </div>

            <div className="achievements-grid">
              {achievements.map((ach) => (
                <div key={ach.id} className={`achievement-card ${ach.unlocked ? 'unlocked' : ''}`}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Award size={17} style={{ color: ach.unlocked ? 'var(--gold-light)' : 'var(--text-muted)' }} />
                    {ach.unlocked && <CheckCircle2 size={15} style={{ color: 'var(--emerald)' }} />}
                  </div>
                  <strong style={{ display: 'block', fontSize: '0.84rem', marginBottom: 3 }}>{ach.title}</strong>
                  <p style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginBottom: 8 }}>{ach.description}</p>
                  <div className="macro-track" style={{ height: 5 }}>
                    <div
                      className="macro-fill"
                      style={{
                        width: `${Math.min(100, Math.round((ach.progress / Math.max(1, ach.target)) * 100))}%`,
                        background: ach.unlocked ? 'var(--gold-gradient)' : 'rgba(216,168,88,0.45)'
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        {/* PERSONALIZED RECOMMENDATIONS */}
        {recommendedFoods.length > 0 && (
          <section style={{ marginBottom: 34 }}>
            <div className="section-header-row">
              <div>
                <span className="eyebrow">Tailored To Your Remaining Target</span>
                <h2 className="display-title" style={{ fontSize: '1.65rem', marginTop: 4 }}>
                  Recommended Recipes For Today
                </h2>
              </div>
              <Link to="/explore" className="btn btn-outline-gold btn-sm">
                View All Dishes <ArrowRight size={15} />
              </Link>
            </div>

            <div className="foods-grid">
              {recommendedFoods.map((food, idx) => (
                <FoodCard
                  key={food._id}
                  food={food}
                  index={idx}
                  badgeLabel="Recommended"
                  isFavorite={favorites.includes(food._id)}
                  onToggleFavorite={handleToggleFavorite}
                  onViewRecipe={openFoodModal}
                  onQuickLog={openFoodModal}
                />
              ))}
            </div>
          </section>
        )}

        {/* EXPLORE BY CATEGORY */}
        <section style={{ marginBottom: 34 }}>
          <div className="section-header-row">
            <div>
              <span className="eyebrow">Popular Food Categories</span>
              <h2 className="display-title" style={{ fontSize: '1.65rem', marginTop: 4 }}>
                Explore Curated Recipes
              </h2>
            </div>
          </div>

          <div className="category-pills-row">
            {Object.entries(categories).map(([cat, count]) => (
              <button
                key={cat}
                type="button"
                className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat} ({count})
              </button>
            ))}
          </div>

          {filteredExplore.length === 0 ? (
            <div className="empty-state">
              <h3>No Recipes Found</h3>
              <p>Try selecting another category or visit Explore Recipes to search the full catalog.</p>
            </div>
          ) : (
            <div className="foods-grid">
              {filteredExplore.map((food, idx) => (
                <FoodCard
                  key={food._id}
                  food={food}
                  index={idx}
                  isFavorite={favorites.includes(food._id)}
                  onToggleFavorite={handleToggleFavorite}
                  onViewRecipe={openFoodModal}
                  onQuickLog={openFoodModal}
                />
              ))}
            </div>
          )}
        </section>

        {/* RECENTLY ADDED + FAVORITES + RECENTLY VIEWED */}
        {recentlyAddedFoods.length > 0 && (
          <section style={{ marginBottom: 34 }}>
            <div className="section-header-row">
              <div>
                <span className="eyebrow">Fresh From The Kitchen</span>
                <h2 className="display-title" style={{ fontSize: '1.55rem', marginTop: 4 }}>
                  Recently Added Recipes
                </h2>
              </div>
            </div>
            <div className="foods-grid">
              {recentlyAddedFoods.map((food, idx) => (
                <FoodCard
                  key={food._id}
                  food={food}
                  index={idx}
                  badgeLabel="New Addition"
                  isFavorite={favorites.includes(food._id)}
                  onToggleFavorite={handleToggleFavorite}
                  onViewRecipe={openFoodModal}
                  onQuickLog={openFoodModal}
                />
              ))}
            </div>
          </section>
        )}

        {favoriteFoods.length > 0 && (
          <section style={{ marginBottom: 34 }}>
            <div className="section-header-row">
              <div>
                <span className="eyebrow">
                  <Heart size={13} /> Saved Collection
                </span>
                <h2 className="display-title" style={{ fontSize: '1.55rem', marginTop: 4 }}>
                  Your Favorite Recipes ({favoriteFoods.length})
                </h2>
              </div>
            </div>
            <div className="foods-grid">
              {favoriteFoods.slice(0, 4).map((food, idx) => (
                <FoodCard
                  key={food._id}
                  food={food}
                  index={idx}
                  isFavorite
                  onToggleFavorite={handleToggleFavorite}
                  onViewRecipe={openFoodModal}
                  onQuickLog={openFoodModal}
                />
              ))}
            </div>
          </section>
        )}

        {recentViewedFoods.length > 0 && (
          <section>
            <div className="section-header-row">
              <div>
                <span className="eyebrow">
                  <Clock size={13} /> Quick Return
                </span>
                <h2 className="display-title" style={{ fontSize: '1.55rem', marginTop: 4 }}>
                  Recently Viewed Recipes
                </h2>
              </div>
            </div>
            <div className="foods-grid">
              {recentViewedFoods.map((food, idx) => (
                <FoodCard
                  key={food._id}
                  food={food}
                  index={idx}
                  isFavorite={favorites.includes(food._id)}
                  onToggleFavorite={handleToggleFavorite}
                  onViewRecipe={openFoodModal}
                  onQuickLog={openFoodModal}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <RecipeDetailModal
        food={activeFood}
        isOpen={Boolean(activeFood)}
        onClose={() => setActiveFood(null)}
        isFavorite={activeFood ? favorites.includes(activeFood._id) : false}
        onToggleFavorite={handleToggleFavorite}
        onLogMeal={logMeal}
        defaultDate={selectedDate}
      />
    </PageTransition>
  )
}
