import { useEffect, useMemo, useState } from 'react'
import { Search, UtensilsCrossed, X } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useUserNutritionData } from '../hooks/useUserNutritionData'
import { PageTransition } from '../components/Reveal'
import FoodCard from '../components/FoodCard'
import RecipeDetailModal from '../components/RecipeDetailModal'
import CelebrationBurst from '../components/CelebrationBurst'
import { SkeletonFoodCard } from '../components/SkeletonCard'
import './UserDashboard.css'

const BASE_CATEGORIES = ['Indian Dishes', 'Fruits', 'Vegetables', 'Grains', 'Dairy', 'Nuts', 'Protein']

export default function ExploreRecipesPage() {
  const { token } = useAuth()
  const {
    foods: allFoods,
    loading: initialLoading,
    favorites,
    selectedDate,
    logMeal,
    handleToggleFavorite,
    recordRecentlyViewed,
    celebrating
  } = useUserNutritionData()

  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState(null)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [category, setCategory] = useState('All')
  const [dietType, setDietType] = useState('All')
  const [sortBy, setSortBy] = useState('newest')
  const [activeFood, setActiveFood] = useState(null)

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setSearchResults(null)
      setSearchError('')
      return
    }

    const timer = setTimeout(async () => {
      try {
        setSearching(true)
        setSearchError('')
        const results = await api.searchFoods(trimmed, token)
        setSearchResults(results)
      } catch (err) {
        setSearchError(err.message || 'Search failed.')
      } finally {
        setSearching(false)
      }
    }, 320)

    return () => clearTimeout(timer)
  }, [query, token])

  const categories = useMemo(() => {
    const dynamic = new Set(BASE_CATEGORIES)
    for (const f of allFoods) {
      if (f.category) dynamic.add(f.category)
    }
    return ['All', ...Array.from(dynamic)]
  }, [allFoods])

  const displayedFoods = useMemo(() => {
    const source = searchResults !== null ? searchResults : allFoods
    const filtered = source.filter((f) => {
      if (category !== 'All' && f.category !== category) return false
      if (dietType !== 'All' && f.foodType !== dietType) return false
      return true
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'protein') return (b.protein || 0) - (a.protein || 0)
      if (sortBy === 'calories-asc') return (a.calories || 0) - (b.calories || 0)
      if (sortBy === 'favorites') {
        return Number(favorites.includes(b._id)) - Number(favorites.includes(a._id))
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    })
  }, [searchResults, allFoods, category, dietType, sortBy, favorites])

  const handleOpenFood = (food) => {
    recordRecentlyViewed(food._id)
    setActiveFood(food)
  }

  return (
    <PageTransition className="user-page">
      <CelebrationBurst active={celebrating} />

      <div className="container">
        <div className="section-header-row">
          <div>
            <span className="eyebrow">Culinary Discovery Vault</span>
            <h1 className="display-title" style={{ fontSize: 'clamp(1.85rem, 3vw, 2.5rem)', marginTop: 6 }}>
              Explore Recipes &amp; Macros
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginTop: 4 }}>
              Search live dishes by name, filter by category or dietary preference, and inspect 13+ nutrients.
            </p>
          </div>
        </div>

        <div className="luxury-frame" style={{ padding: 20, marginBottom: 24 }}>
          <div className="search-toolbar">
            <div className="search-input-wrap">
              <Search size={17} className="search-input-icon" />
              <input
                type="search"
                className="form-input"
                style={{ paddingLeft: 42, paddingRight: query ? 36 : 14 }}
                placeholder="Search recipes by name (e.g., Paneer, Dal, Oats, Apple)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search recipes"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer'
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <select
              className="form-select"
              value={dietType}
              onChange={(e) => setDietType(e.target.value)}
              aria-label="Filter by food type"
            >
              <option value="All">All Diet Types</option>
              <option value="Vegetarian">Vegetarian Only</option>
              <option value="Non-Vegetarian">Non-Vegetarian Only</option>
            </select>

            <select
              className="form-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort recipes"
            >
              <option value="newest">Sort: Recently Added</option>
              <option value="protein">Sort: Highest Protein</option>
              <option value="calories-asc">Sort: Lowest Calories</option>
              <option value="favorites">Sort: Favorites First</option>
            </select>
          </div>

          <div className="category-pills-row" style={{ marginBottom: 0 }}>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-pill ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {searchError && (
          <div className="auth-alert" style={{ marginBottom: 18 }}>
            <span>{searchError}</span>
          </div>
        )}

        {initialLoading || searching ? (
          <div className="foods-grid">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonFoodCard key={i} />
            ))}
          </div>
        ) : displayedFoods.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <UtensilsCrossed size={25} />
            </div>
            <h3>No Matching Dishes</h3>
            <p>
              {query
                ? `No recipes matched "${query}". Try a different keyword or clear filters.`
                : 'No dishes match your active filters yet.'}
            </p>
            <button
              type="button"
              className="btn btn-outline-gold btn-sm"
              onClick={() => {
                setQuery('')
                setCategory('All')
                setDietType('All')
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="foods-grid">
            {displayedFoods.map((food, idx) => (
              <FoodCard
                key={food._id}
                food={food}
                index={idx}
                isFavorite={favorites.includes(food._id)}
                onToggleFavorite={handleToggleFavorite}
                onViewRecipe={handleOpenFood}
                onQuickLog={handleOpenFood}
              />
            ))}
          </div>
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
