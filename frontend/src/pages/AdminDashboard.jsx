import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard,
  UtensilsCrossed,
  PlusCircle,
  Users,
  LogOut,
  ShieldCheck,
  Search,
  Menu,
  X,
  Leaf,
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Pencil,
  Trash2,
  UserPlus
} from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import AnimatedCounter from '../components/AnimatedCounter'
import FoodCard from '../components/FoodCard'
import RecipeDetailModal from '../components/RecipeDetailModal'
import LoadingScreen from '../components/LoadingScreen'
import { FALLBACK_FOOD_SVG } from '../utils/nutrition'
import './AdminDashboard.css'

const DISH_CATEGORIES = [
  'Indian Dishes',
  'Fruits',
  'Vegetables',
  'Grains',
  'Dairy',
  'Nuts',
  'Protein',
  'Other'
]

const INITIAL_DISH = {
  name: '',
  category: 'Indian Dishes',
  image: '',
  servingSize: '100',
  servingUnit: 'g',
  calories: '',
  protein: '',
  carbs: '',
  fats: '',
  fiber: '',
  sugar: '',
  saturatedFat: '',
  cholesterol: '',
  sodium: '',
  potassium: '',
  vitaminC: '',
  calcium: '',
  iron: '',
  foodType: 'Vegetarian'
}

const INITIAL_USER_FORM = {
  name: '',
  age: '',
  email: '',
  password: '',
  height: '',
  weight: '',
  role: 'user'
}

const NUMERIC_DISH_FIELDS = [
  ['servingSize', 'Serving Size'],
  ['calories', 'Calories (kcal)'],
  ['protein', 'Protein (g)'],
  ['carbs', 'Carbs (g)'],
  ['fats', 'Fats (g)'],
  ['fiber', 'Fiber (g)'],
  ['sugar', 'Sugar (g)'],
  ['saturatedFat', 'Saturated Fat (g)'],
  ['cholesterol', 'Cholesterol (mg)'],
  ['sodium', 'Sodium (mg)'],
  ['potassium', 'Potassium (mg)'],
  ['vitaminC', 'Vitamin C (mg)'],
  ['calcium', 'Calcium (mg)'],
  ['iron', 'Iron (mg)']
]

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function mapFoodToForm(food) {
  return {
    name: food.name || '',
    category: food.category || 'Indian Dishes',
    image: food.image || '',
    servingSize: String(food.servingSize ?? 100),
    servingUnit: food.servingUnit || 'g',
    calories: String(food.calories ?? 0),
    protein: String(food.protein ?? 0),
    carbs: String(food.carbs ?? 0),
    fats: String(food.fats ?? 0),
    fiber: String(food.fiber ?? 0),
    sugar: String(food.sugar ?? 0),
    saturatedFat: String(food.saturatedFat ?? 0),
    cholesterol: String(food.cholesterol ?? 0),
    sodium: String(food.sodium ?? 0),
    potassium: String(food.potassium ?? 0),
    vitaminC: String(food.vitaminC ?? 0),
    calcium: String(food.calcium ?? 0),
    iron: String(food.iron ?? 0),
    foodType: food.foodType || 'Vegetarian'
  }
}

export default function AdminDashboard() {
  const { token, user, logout, syncUserProfile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [users, setUsers] = useState([])
  const [foods, setFoods] = useState([])

  // Catalog filters
  const [dishSearch, setDishSearch] = useState('')
  const [dishCategoryFilter, setDishCategoryFilter] = useState('All')
  const [previewFood, setPreviewFood] = useState(null)

  // User filters
  const [userSearch, setUserSearch] = useState('')
  const [userRoleFilter, setUserRoleFilter] = useState('All')

  // Add / Edit Dish state
  const [editingFoodId, setEditingFoodId] = useState(null)
  const [dishForm, setDishForm] = useState(INITIAL_DISH)
  const [dishErrors, setDishErrors] = useState({})
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submittingDish, setSubmittingDish] = useState(false)
  const [deleteFoodTarget, setDeleteFoodTarget] = useState(null)
  const [deletingFood, setDeletingFood] = useState(false)

  // Add / Edit / Delete User state
  const [userModalOpen, setUserModalOpen] = useState(false)
  const [editingUserId, setEditingUserId] = useState(null)
  const [userForm, setUserForm] = useState(INITIAL_USER_FORM)
  const [userFormErrors, setUserFormErrors] = useState({})
  const [submittingUser, setSubmittingUser] = useState(false)
  const [deleteUserTarget, setDeleteUserTarget] = useState(null)
  const [deletingUser, setDeletingUser] = useState(false)

  const fetchAdminData = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const [usersList, foodsList] = await Promise.all([
        api.getAllUsers(token),
        api.getFoods(token)
      ])
      setUsers(usersList)
      setFoods(foodsList)

      const me = usersList.find((u) => u._id === user?.id)
      if (me) syncUserProfile(me)
    } catch (err) {
      setError(err.message || 'Unable to load admin management data.')
    } finally {
      setLoading(false)
    }
  }, [token, user?.id, syncUserProfile])

  useEffect(() => {
    fetchAdminData()
  }, [fetchAdminData])

  const handleLogout = () => {
    logout()
    navigate('/auth')
  }

  const availableCategories = useMemo(() => {
    const set = new Set(DISH_CATEGORIES)
    for (const f of foods) {
      if (f.category) set.add(f.category)
    }
    return Array.from(set)
  }, [foods])

  // Analytics derived from real users & foods
  const stats = useMemo(() => {
    const adminCount = users.filter((u) => u.role === 'admin').length
    const vegCount = foods.filter((f) => f.foodType === 'Vegetarian').length
    const nonVegCount = foods.length - vegCount

    const categoryMap = {}
    for (const f of foods) {
      const cat = f.category || 'Uncategorized'
      categoryMap[cat] = (categoryMap[cat] || 0) + 1
    }

    const recentUsers = [...users]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 5)

    const recentFoods = [...foods]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 4)

    return {
      adminCount,
      vegCount,
      nonVegCount,
      categoryEntries: Object.entries(categoryMap),
      recentUsers,
      recentFoods
    }
  }, [users, foods])

  const filteredFoods = useMemo(() => {
    const q = dishSearch.trim().toLowerCase()
    return foods.filter((f) => {
      if (dishCategoryFilter !== 'All' && (f.category || 'Uncategorized') !== dishCategoryFilter) {
        return false
      }
      if (q && !(f.name || '').toLowerCase().includes(q)) return false
      return true
    })
  }, [foods, dishSearch, dishCategoryFilter])

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase()
    return users.filter((u) => {
      if (userRoleFilter !== 'All' && u.role !== userRoleFilter) return false
      if (q && !u.name?.toLowerCase().includes(q) && !u.email?.toLowerCase().includes(q)) return false
      return true
    })
  }, [users, userSearch, userRoleFilter])

  const validateDishForm = () => {
    const errs = {}
    if (!dishForm.name.trim() || dishForm.name.trim().length < 3) {
      errs.name = 'Dish name must be at least 3 characters.'
    }
    if (!dishForm.image.trim()) {
      errs.image = 'Image URL is required.'
    }
    if (!dishForm.servingUnit.trim()) {
      errs.servingUnit = 'Serving unit is required.'
    }
    for (const [key, label] of NUMERIC_DISH_FIELDS) {
      const val = dishForm[key]
      if (val === '' || val === null || Number.isNaN(Number(val)) || Number(val) < 0) {
        errs[key] = `${label} must be 0 or greater.`
      }
    }
    if (Number(dishForm.servingSize) <= 0) {
      errs.servingSize = 'Serving size must be greater than 0.'
    }
    setDishErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleOpenConfirm = (e) => {
    e.preventDefault()
    if (!validateDishForm()) {
      toast.error('Please complete all required dish fields correctly.')
      return
    }
    setConfirmOpen(true)
  }

  const handleSaveDish = async () => {
    const payload = {
      name: dishForm.name.trim(),
      category: dishForm.category,
      image: dishForm.image.trim(),
      servingSize: Number(dishForm.servingSize),
      servingUnit: dishForm.servingUnit.trim(),
      calories: Number(dishForm.calories),
      protein: Number(dishForm.protein),
      carbs: Number(dishForm.carbs),
      fats: Number(dishForm.fats),
      fiber: Number(dishForm.fiber),
      sugar: Number(dishForm.sugar),
      saturatedFat: Number(dishForm.saturatedFat),
      cholesterol: Number(dishForm.cholesterol),
      sodium: Number(dishForm.sodium),
      potassium: Number(dishForm.potassium),
      vitaminC: Number(dishForm.vitaminC),
      calcium: Number(dishForm.calcium),
      iron: Number(dishForm.iron),
      foodType: dishForm.foodType
    }

    try {
      setSubmittingDish(true)
      if (editingFoodId) {
        await api.updateDish(editingFoodId, payload, token)
        toast.success(`Updated "${payload.name}" in the dish vault.`)
      } else {
        await api.addNewDish(payload, token)
        toast.celebrate(`"${payload.name}" added to the Nutrify Dish Vault!`)
      }
      setConfirmOpen(false)
      setEditingFoodId(null)
      setDishForm(INITIAL_DISH)
      setDishErrors({})
      await fetchAdminData()
      setActiveTab('catalog')
    } catch (err) {
      toast.error(err.message || 'Could not save dish.')
    } finally {
      setSubmittingDish(false)
    }
  }

  const startNewDish = () => {
    setEditingFoodId(null)
    setDishForm(INITIAL_DISH)
    setDishErrors({})
    setActiveTab('add-dish')
  }

  const startEditDish = (food) => {
    setEditingFoodId(food._id)
    setDishForm(mapFoodToForm(food))
    setDishErrors({})
    setActiveTab('add-dish')
  }

  const handleConfirmDeleteFood = async () => {
    if (!deleteFoodTarget) return
    try {
      setDeletingFood(true)
      await api.deleteDish(deleteFoodTarget._id, token)
      toast.info(`Deleted "${deleteFoodTarget.name}" from the catalog.`)
      setDeleteFoodTarget(null)
      await fetchAdminData()
    } catch (err) {
      toast.error(err.message || 'Could not delete dish.')
    } finally {
      setDeletingFood(false)
    }
  }

  // User CRUD handlers
  const openCreateUserModal = () => {
    setEditingUserId(null)
    setUserForm(INITIAL_USER_FORM)
    setUserFormErrors({})
    setUserModalOpen(true)
  }

  const openEditUserModal = (targetUser) => {
    setEditingUserId(targetUser._id)
    setUserForm({
      name: targetUser.name || '',
      age: String(targetUser.age ?? ''),
      email: targetUser.email || '',
      password: '',
      height: String(targetUser.height ?? ''),
      weight: String(targetUser.weight ?? ''),
      role: targetUser.role || 'user'
    })
    setUserFormErrors({})
    setUserModalOpen(true)
  }

  const validateUserForm = () => {
    const errs = {}
    if (!userForm.name.trim() || userForm.name.trim().length < 3) {
      errs.name = 'Name must be at least 3 characters.'
    }
    const ageNum = Number(userForm.age)
    if (!userForm.age || !Number.isFinite(ageNum) || ageNum < 10) {
      errs.age = 'Age must be at least 10.'
    }
    if (!userForm.email.trim() || !EMAIL_REGEX.test(userForm.email.trim())) {
      errs.email = 'Valid email address is required.'
    }
    if (!editingUserId && (!userForm.password || userForm.password.length < 8)) {
      errs.password = 'Password must be at least 8 characters.'
    } else if (editingUserId && userForm.password && userForm.password.length < 8) {
      errs.password = 'New password must be at least 8 characters.'
    }
    const h = Number(userForm.height)
    const w = Number(userForm.weight)
    if (!userForm.height || !Number.isFinite(h) || h <= 0) errs.height = 'Enter height in cm.'
    if (!userForm.weight || !Number.isFinite(w) || w <= 0) errs.weight = 'Enter weight in kg.'
    setUserFormErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSaveUser = async (e) => {
    e.preventDefault()
    if (!validateUserForm()) return

    const payload = {
      name: userForm.name.trim(),
      age: Number(userForm.age),
      email: userForm.email.trim(),
      height: Number(userForm.height),
      weight: Number(userForm.weight),
      role: userForm.role
    }
    if (userForm.password) {
      payload.password = userForm.password
    }

    try {
      setSubmittingUser(true)
      if (editingUserId) {
        await api.updateUser(editingUserId, payload, token)
        toast.success(`Updated user "${payload.name}".`)
      } else {
        await api.createUser(payload, token)
        toast.success(`Created user "${payload.name}".`)
      }
      setUserModalOpen(false)
      await fetchAdminData()
    } catch (err) {
      toast.error(err.message || 'Could not save user.')
    } finally {
      setSubmittingUser(false)
    }
  }

  const handleConfirmDeleteUser = async () => {
    if (!deleteUserTarget) return
    try {
      setDeletingUser(true)
      await api.deleteUser(deleteUserTarget._id, token)
      toast.info(`Deleted user "${deleteUserTarget.name}".`)
      setDeleteUserTarget(null)
      await fetchAdminData()
    } catch (err) {
      toast.error(err.message || 'Could not delete user.')
    } finally {
      setDeletingUser(false)
    }
  }

  const vegPercent = foods.length ? Math.round((stats.vegCount / foods.length) * 100) : 0
  const donutCircumference = 2 * Math.PI * 52
  const donutOffset = donutCircumference * (1 - vegPercent / 100)

  const navItems = [
    { id: 'overview', label: 'Overview & Analytics', icon: LayoutDashboard },
    { id: 'catalog', label: `Dish Catalog (${foods.length})`, icon: UtensilsCrossed },
    { id: 'add-dish', label: editingFoodId ? 'Edit Dish' : 'Add New Dish', icon: PlusCircle },
    { id: 'users', label: `User Directory (${users.length})`, icon: Users }
  ]

  return (
    <div className="admin-shell">
      {/* SIDEBAR */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div className="brand-logo">
              <div className="brand-crest">
                <ChefHat size={20} />
              </div>
              <div>
                <div className="brand-name" style={{ fontSize: '1.3rem' }}>Nutrify</div>
                <div className="brand-tagline">Admin Studio</div>
              </div>
            </div>
            <button
              type="button"
              className="admin-mobile-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="admin-nav-list" aria-label="Admin Navigation">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`admin-nav-btn ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => {
                    if (item.id === 'add-dish' && !editingFoodId) {
                      setDishForm(INITIAL_DISH)
                      setDishErrors({})
                    }
                    setActiveTab(item.id)
                    setSidebarOpen(false)
                  }}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        <div style={{ borderTop: '1px solid rgba(216, 168, 88, 0.16)', paddingTop: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <span className="user-avatar-dot">
              {(user?.name?.[0] || 'A').toUpperCase()}
            </span>
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: 'block', fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name || 'Administrator'}
              </strong>
              <span style={{ fontSize: '0.73rem', color: 'var(--gold-light)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={12} /> Admin Access
              </span>
            </div>
          </div>
          <button type="button" className="btn btn-outline-gold btn-sm" style={{ width: '100%' }} onClick={handleLogout}>
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-main">
        <div className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="admin-mobile-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
            >
              <Menu size={18} />
            </button>
            <div>
              <span className="eyebrow">Culinary Management Console</span>
              <h1 className="display-title" style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)', marginTop: 4 }}>
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={startNewDish}
          >
            <PlusCircle size={15} />
            Publish New Dish
          </button>
        </div>

        {loading ? (
          <LoadingScreen label="Loading Admin studio & MongoDB records..." />
        ) : error ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <AlertTriangle size={26} />
            </div>
            <h3>Failed to Load Admin Data</h3>
            <p>{error}</p>
            <button type="button" className="btn btn-gold" onClick={fetchAdminData}>
              Retry
            </button>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                {/* KPI CARDS */}
                <div className="admin-kpi-grid">
                  <div className="admin-kpi-card">
                    <div>
                      <span className="eyebrow" style={{ fontSize: '0.68rem' }}>Total Users</span>
                      <div className="stat-ring-value" style={{ marginTop: 8 }}>
                        <AnimatedCounter value={users.length} />
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Registered accounts
                      </span>
                    </div>
                    <span className="admin-kpi-icon">
                      <Users size={20} />
                    </span>
                  </div>

                  <div className="admin-kpi-card">
                    <div>
                      <span className="eyebrow" style={{ fontSize: '0.68rem' }}>Total Recipes</span>
                      <div className="stat-ring-value" style={{ marginTop: 8 }}>
                        <AnimatedCounter value={foods.length} />
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Published in catalog
                      </span>
                    </div>
                    <span className="admin-kpi-icon">
                      <UtensilsCrossed size={20} />
                    </span>
                  </div>

                  <div className="admin-kpi-card">
                    <div>
                      <span className="eyebrow" style={{ fontSize: '0.68rem' }}>Vegetarian Dishes</span>
                      <div className="stat-ring-value" style={{ marginTop: 8 }}>
                        <AnimatedCounter value={stats.vegCount} />
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {vegPercent}% of catalog
                      </span>
                    </div>
                    <span className="admin-kpi-icon">
                      <Leaf size={20} />
                    </span>
                  </div>

                  <div className="admin-kpi-card">
                    <div>
                      <span className="eyebrow" style={{ fontSize: '0.68rem' }}>Admin Accounts</span>
                      <div className="stat-ring-value" style={{ marginTop: 8 }}>
                        <AnimatedCounter value={stats.adminCount} />
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Platform curators
                      </span>
                    </div>
                    <span className="admin-kpi-icon">
                      <ShieldCheck size={20} />
                    </span>
                  </div>
                </div>

                {/* CHARTS ROW */}
                <div className="admin-charts-grid">
                  <div className="luxury-frame admin-chart-card">
                    <span className="eyebrow">Catalog Distribution</span>
                    <h2 className="display-title" style={{ fontSize: '1.32rem', marginTop: 4 }}>
                      Recipes by Category
                    </h2>

                    {stats.categoryEntries.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', marginTop: 16 }}>No recipes published yet.</p>
                    ) : (
                      <div className="cat-bar-list">
                        {stats.categoryEntries.map(([cat, count]) => {
                          const pct = Math.round((count / Math.max(1, foods.length)) * 100)
                          return (
                            <div key={cat}>
                              <div className="cat-bar-row-head">
                                <span>{cat}</span>
                                <strong style={{ color: 'var(--gold-light)' }}>
                                  {count} ({pct}%)
                                </strong>
                              </div>
                              <div className="macro-track">
                                <motion.div
                                  className="macro-fill"
                                  initial={{ width: 0 }}
                                  animate={{ width: `${pct}%` }}
                                  transition={{ duration: 0.7 }}
                                  style={{ background: 'var(--gold-gradient)' }}
                                />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  <div className="luxury-frame admin-chart-card">
                    <span className="eyebrow">Dietary Mix</span>
                    <h2 className="display-title" style={{ fontSize: '1.32rem', marginTop: 4 }}>
                      Vegetarian vs Non-Veg
                    </h2>

                    <div className="donut-wrap">
                      <div style={{ position: 'relative', width: 136, height: 136, display: 'grid', placeItems: 'center' }}>
                        <svg width="136" height="136" viewBox="0 0 136 136" style={{ transform: 'rotate(-90deg)' }}>
                          <circle cx="68" cy="68" r="52" fill="none" stroke="rgba(227,101,107,0.35)" strokeWidth="14" />
                          <motion.circle
                            cx="68"
                            cy="68"
                            r="52"
                            fill="none"
                            stroke="#44c085"
                            strokeWidth="14"
                            strokeLinecap="round"
                            strokeDasharray={donutCircumference}
                            initial={{ strokeDashoffset: donutCircumference }}
                            animate={{ strokeDashoffset: donutOffset }}
                            transition={{ duration: 0.85 }}
                          />
                        </svg>
                        <div style={{ position: 'absolute', textAlign: 'center' }}>
                          <strong style={{ display: 'block', fontSize: '1.35rem', color: 'var(--gold-light)' }}>
                            {vegPercent}%
                          </strong>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Veg</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 11, height: 11, borderRadius: 3, background: '#44c085' }} />
                          <span style={{ fontSize: '0.88rem' }}>Vegetarian: <strong>{stats.vegCount}</strong></span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 11, height: 11, borderRadius: 3, background: '#e3656b' }} />
                          <span style={{ fontSize: '0.88rem' }}>Non-Vegetarian: <strong>{stats.nonVegCount}</strong></span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* RECENTLY REGISTERED USERS */}
                <div className="luxury-frame admin-chart-card" style={{ marginBottom: 24 }}>
                  <div className="panel-head">
                    <div>
                      <span className="eyebrow">Recent Activity</span>
                      <h2 className="display-title" style={{ fontSize: '1.35rem', marginTop: 4 }}>
                        Recently Registered Users
                      </h2>
                    </div>
                    <button type="button" className="btn btn-outline-gold btn-sm" onClick={() => setActiveTab('users')}>
                      View Full Directory
                    </button>
                  </div>

                  <div className="table-scroll">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Age</th>
                          <th>Body Metrics</th>
                          <th>Registered</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.recentUsers.map((u) => (
                          <tr key={u._id}>
                            <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{u.name}</td>
                            <td>{u.email}</td>
                            <td>
                              <span className={`badge ${u.role === 'admin' ? 'badge-gold' : 'badge-veg'}`}>
                                {u.role}
                              </span>
                            </td>
                            <td>{u.age} yrs</td>
                            <td>{u.height} cm / {u.weight} kg</td>
                            <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* RECENTLY ADDED RECIPES */}
                <div>
                  <div className="panel-head">
                    <div>
                      <span className="eyebrow">Latest Additions</span>
                      <h2 className="display-title" style={{ fontSize: '1.35rem', marginTop: 4 }}>
                        Recently Added Recipes
                      </h2>
                    </div>
                    <button type="button" className="btn btn-outline-gold btn-sm" onClick={() => setActiveTab('catalog')}>
                      Manage All Dishes
                    </button>
                  </div>
                  <div className="foods-grid">
                    {stats.recentFoods.map((food, idx) => (
                      <FoodCard
                        key={food._id}
                        food={food}
                        index={idx}
                        showLogAction={false}
                        onViewRecipe={setPreviewFood}
                        onEdit={startEditDish}
                        onDelete={setDeleteFoodTarget}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'catalog' && (
              <motion.div
                key="catalog"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <div className="luxury-frame" style={{ padding: 20, marginBottom: 22 }}>
                  <div className="search-toolbar" style={{ gridTemplateColumns: '1.4fr 1fr auto' }}>
                    <div className="search-input-wrap">
                      <Search size={17} className="search-input-icon" />
                      <input
                        type="search"
                        className="form-input"
                        style={{ paddingLeft: 42 }}
                        placeholder="Filter catalog dishes by name..."
                        value={dishSearch}
                        onChange={(e) => setDishSearch(e.target.value)}
                      />
                    </div>
                    <select
                      className="form-select"
                      value={dishCategoryFilter}
                      onChange={(e) => setDishCategoryFilter(e.target.value)}
                    >
                      <option value="All">All Categories</option>
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    <button type="button" className="btn btn-gold btn-sm" onClick={startNewDish}>
                      <PlusCircle size={15} /> Add Dish
                    </button>
                  </div>
                </div>

                {filteredFoods.length === 0 ? (
                  <div className="empty-state">
                    <h3>No Dishes Match Filter</h3>
                    <p>Adjust your search or add a new dish to the Nutrify catalog.</p>
                  </div>
                ) : (
                  <div className="foods-grid">
                    {filteredFoods.map((food, idx) => (
                      <FoodCard
                        key={food._id}
                        food={food}
                        index={idx}
                        showLogAction={false}
                        onViewRecipe={setPreviewFood}
                        onEdit={startEditDish}
                        onDelete={setDeleteFoodTarget}
                      />
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'add-dish' && (
              <motion.div
                key="add-dish"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <div className="luxury-frame" style={{ padding: 28 }}>
                  <form onSubmit={handleOpenConfirm} className="dish-form-grid" noValidate>
                    <h2 className="dish-form-section-title">
                      1. Culinary Details &amp; Media {editingFoodId ? '(Editing Existing Dish)' : ''}
                    </h2>

                    <div className="form-group">
                      <label className="form-label" htmlFor="dish-name">Dish Name (min 3 chars)</label>
                      <input
                        id="dish-name"
                        type="text"
                        className={`form-input ${dishErrors.name ? 'has-error' : ''}`}
                        placeholder="e.g., Paneer Tikka Masala"
                        value={dishForm.name}
                        onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
                      />
                      {dishErrors.name && <span className="form-error">{dishErrors.name}</span>}
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="dish-cat">Category</label>
                      <select
                        id="dish-cat"
                        className="form-select"
                        value={dishForm.category}
                        onChange={(e) => setDishForm({ ...dishForm, category: e.target.value })}
                      >
                        {availableCategories.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="dish-type">Food Type</label>
                      <select
                        id="dish-type"
                        className="form-select"
                        value={dishForm.foodType}
                        onChange={(e) => setDishForm({ ...dishForm, foodType: e.target.value })}
                      >
                        <option value="Vegetarian">Vegetarian</option>
                        <option value="Non-Vegetarian">Non-Vegetarian</option>
                      </select>
                    </div>

                    <div className="form-group" style={{ gridColumn: 'span 2' }}>
                      <label className="form-label" htmlFor="dish-image">Image URL</label>
                      <input
                        id="dish-image"
                        type="url"
                        className={`form-input ${dishErrors.image ? 'has-error' : ''}`}
                        placeholder="https://images.unsplash.com/..."
                        value={dishForm.image}
                        onChange={(e) => setDishForm({ ...dishForm, image: e.target.value })}
                      />
                      {dishErrors.image && <span className="form-error">{dishErrors.image}</span>}
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="dish-unit">Serving Unit</label>
                      <input
                        id="dish-unit"
                        type="text"
                        className={`form-input ${dishErrors.servingUnit ? 'has-error' : ''}`}
                        placeholder="g / ml / piece"
                        value={dishForm.servingUnit}
                        onChange={(e) => setDishForm({ ...dishForm, servingUnit: e.target.value })}
                      />
                      {dishErrors.servingUnit && <span className="form-error">{dishErrors.servingUnit}</span>}
                    </div>

                    <h2 className="dish-form-section-title">2. Full 13-Nutrient Profile (Per Serving)</h2>

                    {NUMERIC_DISH_FIELDS.map(([key, label]) => (
                      <div key={key} className="form-group">
                        <label className="form-label" htmlFor={`dish-${key}`}>{label}</label>
                        <input
                          id={`dish-${key}`}
                          type="number"
                          min="0"
                          step="any"
                          className={`form-input ${dishErrors[key] ? 'has-error' : ''}`}
                          placeholder="0"
                          value={dishForm[key]}
                          onChange={(e) => setDishForm({ ...dishForm, [key]: e.target.value })}
                        />
                        {dishErrors[key] && <span className="form-error">{dishErrors[key]}</span>}
                      </div>
                    ))}

                    <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 10 }}>
                      {editingFoodId && (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => {
                            setEditingFoodId(null)
                            setDishForm(INITIAL_DISH)
                            setDishErrors({})
                            setActiveTab('catalog')
                          }}
                        >
                          Cancel Edit
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                          setEditingFoodId(null)
                          setDishForm(INITIAL_DISH)
                          setDishErrors({})
                        }}
                      >
                        Reset Form
                      </button>
                      <button type="submit" className="btn btn-gold">
                        <CheckCircle2 size={16} />
                        {editingFoodId ? 'Review & Update Dish' : 'Review & Publish Dish'}
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>
            )}

            {activeTab === 'users' && (
              <motion.div
                key="users"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <div className="luxury-frame" style={{ padding: 20, marginBottom: 22 }}>
                  <div className="search-toolbar" style={{ gridTemplateColumns: '1.4fr 1fr auto' }}>
                    <div className="search-input-wrap">
                      <Search size={17} className="search-input-icon" />
                      <input
                        type="search"
                        className="form-input"
                        style={{ paddingLeft: 42 }}
                        placeholder="Search users by name or email..."
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                      />
                    </div>
                    <select
                      className="form-select"
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                    >
                      <option value="All">All Roles ({users.length})</option>
                      <option value="user">Members (user)</option>
                      <option value="admin">Administrators (admin)</option>
                    </select>
                    <button type="button" className="btn btn-gold btn-sm" onClick={openCreateUserModal}>
                      <UserPlus size={15} /> Add User
                    </button>
                  </div>
                </div>

                <div className="luxury-frame admin-chart-card">
                  <div className="table-scroll">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Age</th>
                          <th>Height</th>
                          <th>Weight</th>
                          <th>Joined</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((u) => {
                          const isSelf = String(u._id) === String(user?.id)
                          return (
                            <tr key={u._id}>
                              <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{u.name}</td>
                              <td>{u.email}</td>
                              <td>
                                <span className={`badge ${u.role === 'admin' ? 'badge-gold' : 'badge-veg'}`}>
                                  {u.role}
                                </span>
                              </td>
                              <td>{u.age}</td>
                              <td>{u.height} cm</td>
                              <td>{u.weight} kg</td>
                              <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                              <td>
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => openEditUserModal(u)}
                                    aria-label={`Edit ${u.name}`}
                                    title="Edit user"
                                  >
                                    <Pencil size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-crimson btn-sm"
                                    disabled={isSelf}
                                    onClick={() => setDeleteUserTarget(u)}
                                    aria-label={`Delete ${u.name}`}
                                    title={isSelf ? 'Cannot delete current admin' : 'Delete user'}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* DISH MACRO PREVIEW MODAL (Admin read-only inspection) */}
      <RecipeDetailModal
        food={previewFood}
        isOpen={Boolean(previewFood)}
        onClose={() => setPreviewFood(null)}
        canLog={false}
      />

      {/* PUBLISH / UPDATE DISH CONFIRMATION MODAL */}
      <AnimatePresence>
        {confirmOpen && (
          <motion.div
            className="confirm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !submittingDish && setConfirmOpen(false)}
          >
            <motion.div
              className="confirm-modal"
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="eyebrow">
                {editingFoodId ? 'Confirm Dish Update' : 'Confirm Dish Publication'}
              </span>
              <h3 className="display-title" style={{ fontSize: '1.55rem', margin: '8px 0 12px' }}>
                {editingFoodId ? `Save changes to “${dishForm.name}”?` : `Add “${dishForm.name}” to Catalog?`}
              </h3>

              <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 18 }}>
                <img
                  src={dishForm.image || FALLBACK_FOOD_SVG}
                  alt={dishForm.name}
                  style={{ width: 76, height: 76, borderRadius: 12, objectFit: 'cover', border: '1px solid var(--gold-border)' }}
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = FALLBACK_FOOD_SVG
                  }}
                />
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  <div><strong style={{ color: 'var(--gold-light)' }}>{dishForm.category}</strong> • {dishForm.foodType}</div>
                  <div>{dishForm.calories} kcal • {dishForm.protein}g protein • {dishForm.carbs}g carbs</div>
                  <div>Serving: {dishForm.servingSize} {dishForm.servingUnit}</div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={submittingDish}
                  onClick={() => setConfirmOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  disabled={submittingDish}
                  onClick={handleSaveDish}
                >
                  {submittingDish ? 'Saving...' : editingFoodId ? 'Confirm & Update' : 'Confirm & Publish'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE DISH CONFIRMATION MODAL */}
      <AnimatePresence>
        {deleteFoodTarget && (
          <motion.div
            className="confirm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !deletingFood && setDeleteFoodTarget(null)}
          >
            <motion.div
              className="confirm-modal"
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="eyebrow">Delete Recipe</span>
              <h3 className="display-title" style={{ fontSize: '1.5rem', margin: '8px 0 10px' }}>
                Remove “{deleteFoodTarget.name}”?
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 20 }}>
                This permanently deletes the dish from the catalog and removes related track logs.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={deletingFood}
                  onClick={() => setDeleteFoodTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-crimson btn-sm"
                  disabled={deletingFood}
                  onClick={handleConfirmDeleteFood}
                >
                  {deletingFood ? 'Deleting...' : 'Delete Dish'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CREATE / EDIT USER MODAL */}
      <AnimatePresence>
        {userModalOpen && (
          <motion.div
            className="confirm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !submittingUser && setUserModalOpen(false)}
          >
            <motion.div
              className="confirm-modal"
              style={{ maxWidth: 540 }}
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="eyebrow">
                {editingUserId ? 'Update Account' : 'Create Account'}
              </span>
              <h3 className="display-title" style={{ fontSize: '1.5rem', margin: '8px 0 16px' }}>
                {editingUserId ? `Edit ${userForm.name || 'User'}` : 'Add New Member or Admin'}
              </h3>

              <form onSubmit={handleSaveUser} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="admin-user-name">Full Name</label>
                    <input
                      id="admin-user-name"
                      type="text"
                      className={`form-input ${userFormErrors.name ? 'has-error' : ''}`}
                      value={userForm.name}
                      onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                    />
                    {userFormErrors.name && <span className="form-error">{userFormErrors.name}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="admin-user-age">Age</label>
                    <input
                      id="admin-user-age"
                      type="number"
                      min="10"
                      className={`form-input ${userFormErrors.age ? 'has-error' : ''}`}
                      value={userForm.age}
                      onChange={(e) => setUserForm({ ...userForm, age: e.target.value })}
                    />
                    {userFormErrors.age && <span className="form-error">{userFormErrors.age}</span>}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-user-email">Email</label>
                  <input
                    id="admin-user-email"
                    type="email"
                    className={`form-input ${userFormErrors.email ? 'has-error' : ''}`}
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  />
                  {userFormErrors.email && <span className="form-error">{userFormErrors.email}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-user-password">
                    {editingUserId ? 'New Password (leave blank to keep existing)' : 'Password (min 8 chars)'}
                  </label>
                  <input
                    id="admin-user-password"
                    type="password"
                    className={`form-input ${userFormErrors.password ? 'has-error' : ''}`}
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  />
                  {userFormErrors.password && <span className="form-error">{userFormErrors.password}</span>}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="admin-user-height">Height (cm)</label>
                    <input
                      id="admin-user-height"
                      type="number"
                      min="50"
                      step="any"
                      className={`form-input ${userFormErrors.height ? 'has-error' : ''}`}
                      value={userForm.height}
                      onChange={(e) => setUserForm({ ...userForm, height: e.target.value })}
                    />
                    {userFormErrors.height && <span className="form-error">{userFormErrors.height}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="admin-user-weight">Weight (kg)</label>
                    <input
                      id="admin-user-weight"
                      type="number"
                      min="20"
                      step="any"
                      className={`form-input ${userFormErrors.weight ? 'has-error' : ''}`}
                      value={userForm.weight}
                      onChange={(e) => setUserForm({ ...userForm, weight: e.target.value })}
                    />
                    {userFormErrors.weight && <span className="form-error">{userFormErrors.weight}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="admin-user-role">Role</label>
                    <select
                      id="admin-user-role"
                      className="form-select"
                      value={userForm.role}
                      onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                    >
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={submittingUser}
                    onClick={() => setUserModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-gold btn-sm" disabled={submittingUser}>
                    {submittingUser ? 'Saving...' : editingUserId ? 'Save Changes' : 'Create User'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE USER CONFIRMATION MODAL */}
      <AnimatePresence>
        {deleteUserTarget && (
          <motion.div
            className="confirm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !deletingUser && setDeleteUserTarget(null)}
          >
            <motion.div
              className="confirm-modal"
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="eyebrow">Delete User</span>
              <h3 className="display-title" style={{ fontSize: '1.5rem', margin: '8px 0 10px' }}>
                Remove “{deleteUserTarget.name}”?
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 20 }}>
                This permanently deletes {deleteUserTarget.email} and their meal tracking logs.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={deletingUser}
                  onClick={() => setDeleteUserTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-crimson btn-sm"
                  disabled={deletingUser}
                  onClick={handleConfirmDeleteUser}
                >
                  {deletingUser ? 'Deleting...' : 'Delete User'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
