import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, toInputDateString } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useUserPrefs } from '../context/UserPrefsContext'
import {
  buildRealAchievements,
  computeTrackingAnalytics,
  pickRecipeOfTheDay,
  sumTrackNutrients
} from '../utils/nutrition'

export function useUserNutritionData(initialDate) {
  const { token, user, syncUserProfile } = useAuth()
  const toast = useToast()
  const {
    favorites,
    recentlyViewed,
    calorieTarget,
    proteinTarget,
    carbsTarget,
    fatsTarget,
    weeklyDaysGoal,
    toggleFavorite,
    recordRecentlyViewed
  } = useUserPrefs()

  const [selectedDate, setSelectedDate] = useState(initialDate || toInputDateString(new Date()))
  const selectedDateRef = useRef(selectedDate)
  selectedDateRef.current = selectedDate

  const [foods, setFoods] = useState([])
  const [historyTracks, setHistoryTracks] = useState([])
  const [dayTracks, setDayTracks] = useState([])
  const [loading, setLoading] = useState(true)
  const [dayLoading, setDayLoading] = useState(false)
  const [error, setError] = useState('')
  const [celebrating, setCelebrating] = useState(false)

  const loadInitialData = useCallback(async () => {
    if (!token || !user?.id) return
    setLoading(true)
    setError('')
    try {
      const targetDate = selectedDateRef.current
      const [foodsList, allTracks, dateTracks] = await Promise.all([
        api.getFoods(token),
        api.getUserTrackHistory(user.id, token),
        api.getUserTrackByDate(user.id, targetDate, token)
      ])
      setFoods(foodsList)
      setHistoryTracks(allTracks)
      setDayTracks(dateTracks)

      const populatedUser = dateTracks.find((t) => t.userId && typeof t.userId === 'object')?.userId
      if (populatedUser) {
        syncUserProfile(populatedUser)
      }
    } catch (err) {
      setError(err.message || 'Failed to load nutrition data.')
    } finally {
      setLoading(false)
    }
  }, [token, user?.id, syncUserProfile])

  useEffect(() => {
    loadInitialData()
  }, [loadInitialData])

  const changeDate = useCallback(
    async (nextDate) => {
      if (!nextDate) return
      setSelectedDate(nextDate)
      selectedDateRef.current = nextDate
      if (!token || !user?.id) return
      setDayLoading(true)
      try {
        const dateTracks = await api.getUserTrackByDate(user.id, nextDate, token)
        setDayTracks(dateTracks)
        const populatedUser = dateTracks.find((t) => t.userId && typeof t.userId === 'object')?.userId
        if (populatedUser) {
          syncUserProfile(populatedUser)
        }
      } catch (err) {
        toast.error(err.message || 'Could not load meals for selected date.')
      } finally {
        setDayLoading(false)
      }
    },
    [token, user?.id, syncUserProfile, toast]
  )

  const analytics = useMemo(
    () => computeTrackingAnalytics(historyTracks, foods, calorieTarget),
    [historyTracks, foods, calorieTarget]
  )

  const dayTotals = useMemo(
    () => sumTrackNutrients(dayTracks, analytics.foodsById),
    [dayTracks, analytics.foodsById]
  )

  const todayYmd = toInputDateString(new Date())
  const todayTotals = useMemo(() => {
    if (selectedDate === todayYmd) return dayTotals
    return sumTrackNutrients(analytics.byDateMap[todayYmd] || [], analytics.foodsById)
  }, [selectedDate, todayYmd, dayTotals, analytics])

  const recipeOfTheDay = useMemo(() => pickRecipeOfTheDay(foods), [foods])

  const achievements = useMemo(
    () =>
      buildRealAchievements({
        totalMealsLogged: analytics.totalMealsLogged,
        streak: analytics.streak,
        distinctDishesLogged: analytics.distinctDishesLogged,
        favoritesCount: favorites.length,
        todayTotals,
        calorieTarget,
        proteinTarget
      }),
    [analytics, favorites.length, todayTotals, calorieTarget, proteinTarget]
  )

  const refreshTracksForDate = useCallback(
    async (targetDate) => {
      if (!token || !user?.id) return []
      const [updatedHistory, updatedDay] = await Promise.all([
        api.getUserTrackHistory(user.id, token),
        api.getUserTrackByDate(user.id, targetDate, token)
      ])
      setHistoryTracks(updatedHistory)
      setSelectedDate(targetDate)
      selectedDateRef.current = targetDate
      setDayTracks(updatedDay)

      const populatedUser = updatedDay.find((t) => t.userId && typeof t.userId === 'object')?.userId
      if (populatedUser) syncUserProfile(populatedUser)

      return updatedDay
    },
    [token, user?.id, syncUserProfile]
  )

  const logMeal = useCallback(
    async ({ food, quantity, date }) => {
      if (!token || !user?.id || !food?._id) return
      const targetDate = date || selectedDate
      const prevCalories = todayTotals.calories

      await api.addFoodTrack(
        {
          userId: user.id,
          foodId: food._id,
          date: targetDate,
          quantity
        },
        token
      )

      const updatedDay = await refreshTracksForDate(targetDate)
      const newDayTotals = sumTrackNutrients(updatedDay, analytics.foodsById)
      const hitGoalNow =
        targetDate === todayYmd &&
        prevCalories < calorieTarget * 0.8 &&
        newDayTotals.calories >= calorieTarget * 0.8

      if (hitGoalNow) {
        setCelebrating(true)
        setTimeout(() => setCelebrating(false), 1800)
        toast.celebrate(`Logged ${food.name}! Daily nutrition milestone achieved!`)
      } else {
        toast.success(`Added ${food.name} (${quantity} ${food.servingUnit || 'g'}) to your log.`)
      }
    },
    [
      token,
      user?.id,
      selectedDate,
      todayTotals.calories,
      todayYmd,
      calorieTarget,
      analytics.foodsById,
      refreshTracksForDate,
      toast
    ]
  )

  const updateMeal = useCallback(
    async (trackId, updates) => {
      if (!token || !user?.id || !trackId) return
      await api.updateFoodTrack(trackId, updates, token)
      await refreshTracksForDate(selectedDate)
      toast.success('Meal entry updated.')
    },
    [token, user?.id, selectedDate, refreshTracksForDate, toast]
  )

  const deleteMeal = useCallback(
    async (trackId) => {
      if (!token || !user?.id || !trackId) return
      await api.deleteFoodTrack(trackId, token)
      await refreshTracksForDate(selectedDate)
      toast.info('Meal entry removed from your log.')
    },
    [token, user?.id, selectedDate, refreshTracksForDate, toast]
  )

  const handleToggleFavorite = useCallback(
    (food) => {
      const added = toggleFavorite(food._id)
      toast.info(added ? `Saved "${food.name}" to favorites.` : `Removed "${food.name}" from favorites.`)
    },
    [toggleFavorite, toast]
  )

  return {
    user,
    foods,
    historyTracks,
    dayTracks,
    selectedDate,
    changeDate,
    loading,
    dayLoading,
    error,
    reload: loadInitialData,
    analytics,
    dayTotals,
    todayTotals,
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
    updateMeal,
    deleteMeal,
    handleToggleFavorite,
    recordRecentlyViewed,
    celebrating
  }
}
