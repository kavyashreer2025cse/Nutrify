import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Sparkles,
  CheckCircle2,
  Eye,
  EyeOff,
  AlertCircle,
  User,
  ShieldCheck,
  ArrowRight
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageTransition } from '../components/Reveal'
import './AuthPage.css'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login'
  const [mode, setMode] = useState(initialMode)

  const { login, register, isAuthenticated, isAdmin } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    const paramMode = searchParams.get('mode')
    if (paramMode === 'register' || paramMode === 'login') {
      setMode(paramMode)
    }
  }, [searchParams])

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isAdmin ? '/admin' : '/dashboard', { replace: true })
    }
  }, [isAuthenticated, isAdmin, navigate])

  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const [loginForm, setLoginForm] = useState({
    email: '',
    password: ''
  })

  const [regForm, setRegForm] = useState({
    name: '',
    age: '',
    email: '',
    password: '',
    height: '',
    weight: '',
    role: 'user'
  })

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setServerError('')
    setFieldErrors({})
    setSearchParams({ mode: nextMode })
  }

  const validateLogin = () => {
    const errs = {}
    if (!loginForm.email.trim()) errs.email = 'Email address is required.'
    else if (!EMAIL_REGEX.test(loginForm.email.trim())) errs.email = 'Enter a valid email address.'
    if (!loginForm.password) errs.password = 'Password is required.'
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const validateRegister = () => {
    const errs = {}
    if (!regForm.name.trim() || regForm.name.trim().length < 3) {
      errs.name = 'Name must be at least 3 characters.'
    }
    const ageNum = Number(regForm.age)
    if (!regForm.age || !Number.isFinite(ageNum) || ageNum < 10 || ageNum > 120) {
      errs.age = 'Minimum age is 10 years.'
    }
    if (!regForm.email.trim()) {
      errs.email = 'Email is required.'
    } else if (!EMAIL_REGEX.test(regForm.email.trim())) {
      errs.email = 'Please enter a valid email address.'
    }
    if (!regForm.password || regForm.password.length < 8) {
      errs.password = 'Password must be at least 8 characters.'
    }
    const heightNum = Number(regForm.height)
    if (!regForm.height || !Number.isFinite(heightNum) || heightNum <= 0) {
      errs.height = 'Enter your height in cm.'
    }
    const weightNum = Number(regForm.weight)
    if (!regForm.weight || !Number.isFinite(weightNum) || weightNum <= 0) {
      errs.weight = 'Enter your weight in kg.'
    }
    if (!['user', 'admin'].includes(regForm.role)) {
      errs.role = 'Please choose an account role.'
    }
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    if (!validateLogin()) return

    try {
      setSubmitting(true)
      const signedInUser = await login(loginForm)
      toast.success(`Welcome back, ${signedInUser.name}!`)
      navigate(signedInUser.role === 'admin' ? '/admin' : '/dashboard', { replace: true })
    } catch (err) {
      setServerError(err.message || 'Sign in failed. Please check your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    if (!validateRegister()) return

    try {
      setSubmitting(true)
      await register(regForm)
      toast.success('Account registered successfully! You can now sign in.')
      setLoginForm({ email: regForm.email.trim(), password: '' })
      switchMode('login')
    } catch (err) {
      setServerError(err.message || 'Registration failed. Please verify your details.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PageTransition className="auth-page">
      <div className="container">
        <div className="auth-shell">
          <div className="auth-showcase-panel">
            <div>
              <span className="eyebrow">
                <Sparkles size={14} />
                Nutrify Member Portal
              </span>
              <h1 className="display-title" style={{ fontSize: '2.25rem', margin: '14px 0 12px' }}>
                Elevate Your <span className="gold-text">Daily Nutrition</span>
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                Access curated culinary dishes, complete 13-nutrient breakdowns, daily calorie
                targets, and dedicated role dashboards.
              </p>

              <ul className="auth-perks">
                <li>
                  <CheckCircle2 size={17} style={{ color: 'var(--gold-light)' }} />
                  Real-time meal logging &amp; date-filtered intake
                </li>
                <li>
                  <CheckCircle2 size={17} style={{ color: 'var(--gold-light)' }} />
                  Personalized BMR &amp; macro target tracking
                </li>
                <li>
                  <CheckCircle2 size={17} style={{ color: 'var(--gold-light)' }} />
                  7-day visual progress charts &amp; streak badges
                </li>
                <li>
                  <CheckCircle2 size={17} style={{ color: 'var(--gold-light)' }} />
                  Separate Admin catalog &amp; user directory tools
                </li>
              </ul>
            </div>

            <div
              style={{
                marginTop: 32,
                padding: '14px 16px',
                borderRadius: 12,
                background: 'rgba(10, 7, 5, 0.78)',
                border: '1px solid var(--gold-border)',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)'
              }}
            >
              <strong style={{ color: 'var(--gold-light)', display: 'block', marginBottom: 3 }}>
                Security Notice
              </strong>
              Login &amp; registration endpoints enforce a 5-attempt rate limit per 5 minutes for
              your account safety.
            </div>
          </div>

          <div className="auth-form-panel">
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
                onClick={() => switchMode('login')}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
                onClick={() => switchMode('register')}
              >
                Create Account
              </button>
            </div>

            {serverError && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="auth-alert"
                style={{ marginBottom: 18 }}
                role="alert"
              >
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{serverError}</span>
              </motion.div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <h2 className="display-title" style={{ fontSize: '1.65rem' }}>
                    Welcome Back
                  </h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    Sign in to continue to your Member or Admin portal.
                  </p>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="login-email">Email Address</label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className={`form-input ${fieldErrors.email ? 'has-error' : ''}`}
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  />
                  {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="login-password">Password</label>
                  <div className="password-wrap">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className={`form-input ${fieldErrors.password ? 'has-error' : ''}`}
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      style={{ paddingRight: 42 }}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
                </div>

                <button type="submit" className="btn btn-gold" disabled={submitting} style={{ marginTop: 6 }}>
                  {submitting ? 'Signing In...' : 'Sign In to Nutrify'}
                  <ArrowRight size={17} />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <h2 className="display-title" style={{ fontSize: '1.65rem' }}>
                    Create Your Profile
                  </h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    Required body metrics power your personalized daily calorie &amp; BMI insights.
                  </p>
                </div>

                <div className="auth-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-name">Full Name (min 3 chars)</label>
                    <input
                      id="reg-name"
                      type="text"
                      placeholder="Kavya Shree"
                      className={`form-input ${fieldErrors.name ? 'has-error' : ''}`}
                      value={regForm.name}
                      onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    />
                    {fieldErrors.name && <span className="form-error">{fieldErrors.name}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-age">Age (min 10)</label>
                    <input
                      id="reg-age"
                      type="number"
                      min="10"
                      max="120"
                      placeholder="24"
                      className={`form-input ${fieldErrors.age ? 'has-error' : ''}`}
                      value={regForm.age}
                      onChange={(e) => setRegForm({ ...regForm, age: e.target.value })}
                    />
                    {fieldErrors.age && <span className="form-error">{fieldErrors.age}</span>}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-email">Email Address</label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className={`form-input ${fieldErrors.email ? 'has-error' : ''}`}
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  />
                  {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-password">Password (min 8 chars)</label>
                  <div className="password-wrap">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimum 8 characters"
                      className={`form-input ${fieldErrors.password ? 'has-error' : ''}`}
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                      style={{ paddingRight: 42 }}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
                </div>

                <div className="auth-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-height">Height (cm)</label>
                    <input
                      id="reg-height"
                      type="number"
                      min="50"
                      step="any"
                      placeholder="168"
                      className={`form-input ${fieldErrors.height ? 'has-error' : ''}`}
                      value={regForm.height}
                      onChange={(e) => setRegForm({ ...regForm, height: e.target.value })}
                    />
                    {fieldErrors.height && <span className="form-error">{fieldErrors.height}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-weight">Weight (kg)</label>
                    <input
                      id="reg-weight"
                      type="number"
                      min="20"
                      step="any"
                      placeholder="64"
                      className={`form-input ${fieldErrors.weight ? 'has-error' : ''}`}
                      value={regForm.weight}
                      onChange={(e) => setRegForm({ ...regForm, weight: e.target.value })}
                    />
                    {fieldErrors.weight && <span className="form-error">{fieldErrors.weight}</span>}
                  </div>
                </div>

                <div className="form-group">
                  <span className="form-label">Account Role</span>
                  <div className="role-selector">
                    <button
                      type="button"
                      className={`role-card-btn ${regForm.role === 'user' ? 'selected' : ''}`}
                      onClick={() => setRegForm({ ...regForm, role: 'user' })}
                    >
                      <strong>
                        <User size={15} />
                        Member (User)
                      </strong>
                      <span>Explore recipes &amp; track daily nutrition</span>
                    </button>
                    <button
                      type="button"
                      className={`role-card-btn ${regForm.role === 'admin' ? 'selected' : ''}`}
                      onClick={() => setRegForm({ ...regForm, role: 'admin' })}
                    >
                      <strong>
                        <ShieldCheck size={15} />
                        Administrator
                      </strong>
                      <span>Curate dish catalog &amp; view users</span>
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn btn-crimson" disabled={submitting} style={{ marginTop: 6 }}>
                  {submitting ? 'Creating Account...' : 'Register Account'}
                  <ArrowRight size={17} />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  )
}
