import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import { estimateDailyCalorieTarget } from '../utils/nutrition'

const UserPrefsContext = createContext(null)

function getPrefsKey(userId) {
  return `nutrify_user_prefs_${userId || 'guest'}`
}

export function UserPrefsProvider({ children }) {
  const { user } = useAuth()
  const storageKey = getPrefsKey(user?.id)

  const defaultCalorieTarget = estimateDailyCalorieTarget(user)

  const [prefs, setPrefs] = useState({
    favorites: [],
    recentlyViewed: [],
    calorieTarget: defaultCalorieTarget,
    proteinTarget: Math.round((defaultCalorieTarget * 0.25) / 4),
    carbsTarget: Math.round((defaultCalorieTarget * 0.45) / 4),
    fatsTarget: Math.round((defaultCalorieTarget * 0.3) / 9),
    weeklyDaysGoal: 5
  })

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) {
        const parsed = JSON.parse(saved)
        setPrefs((prev) => ({
          ...prev,
          ...parsed,
          calorieTarget: parsed.calorieTarget || estimateDailyCalorieTarget(user)
        }))
      } else {
        const cal = estimateDailyCalorieTarget(user)
        setPrefs({
          favorites: [],
          recentlyViewed: [],
          calorieTarget: cal,
          proteinTarget: Math.round((cal * 0.25) / 4),
          carbsTarget: Math.round((cal * 0.45) / 4),
          fatsTarget: Math.round((cal * 0.3) / 9),
          weeklyDaysGoal: 5
        })
      }
    } catch {
      // Ignore storage error
    }
  }, [storageKey, user])

  const persist = useCallback(
    (updater) => {
      setPrefs((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }
        try {
          localStorage.setItem(storageKey, JSON.stringify(next))
        } catch {
          // Ignore storage error
        }
        return next
      })
    },
    [storageKey]
  )

  const toggleFavorite = useCallback(
    (foodId) => {
      if (!foodId) return false
      let added = false
      persist((prev) => {
        const exists = prev.favorites.includes(foodId)
        added = !exists
        return {
          ...prev,
          favorites: exists
            ? prev.favorites.filter((id) => id !== foodId)
            : [foodId, ...prev.favorites]
        }
      })
      return added
    },
    [persist]
  )

  const recordRecentlyViewed = useCallback(
    (foodId) => {
      if (!foodId) return
      persist((prev) => ({
        ...prev,
        recentlyViewed: [foodId, ...prev.recentlyViewed.filter((id) => id !== foodId)].slice(0, 8)
      }))
    },
    [persist]
  )

  const updateTargets = useCallback(
    (targets) => {
      persist((prev) => ({
        ...prev,
        calorieTarget: Number(targets.calorieTarget) || prev.calorieTarget,
        proteinTarget: Number(targets.proteinTarget) || prev.proteinTarget,
        carbsTarget: Number(targets.carbsTarget) || prev.carbsTarget,
        fatsTarget: Number(targets.fatsTarget) || prev.fatsTarget,
        weeklyDaysGoal: Number(targets.weeklyDaysGoal) || prev.weeklyDaysGoal
      }))
    },
    [persist]
  )

  const value = useMemo(
    () => ({
      ...prefs,
      toggleFavorite,
      recordRecentlyViewed,
      updateTargets
    }),
    [prefs, toggleFavorite, recordRecentlyViewed, updateTargets]
  )

  return <UserPrefsContext.Provider value={value}>{children}</UserPrefsContext.Provider>
}

export function useUserPrefs() {
  const ctx = useContext(UserPrefsContext)
  if (!ctx) {
    throw new Error('useUserPrefs must be used within a UserPrefsProvider')
  }
  return ctx
}
