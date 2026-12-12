import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  UtensilsCrossed,
  Menu,
  X,
  LogOut,
  Sparkles,
  Flame,
  ShieldCheck,
  ArrowRight
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './Navbar.css'

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  // AdminDashboard has its own dedicated sidebar shell
  if (isAuthenticated && isAdmin && location.pathname.startsWith('/admin')) {
    return null
  }

  const handleLogout = () => {
    setMobileOpen(false)
    logout()
    navigate('/')
  }

  const publicLinks = [
    { label: 'Home', to: '/#hero' },
    { label: 'Specialties', to: '/#specialties' },
    { label: 'Showcase', to: '/#showcase' },
    { label: 'Why Nutrify', to: '/#benefits' },
    { label: 'Reviews', to: '/#testimonials' }
  ]

  const userLinks = [
    { label: 'Dashboard', to: '/dashboard' },
    { label: 'Explore Recipes', to: '/explore' },
    { label: 'Food Tracker', to: '/tracker' },
    { label: 'Profile & Goals', to: '/profile' }
  ]

  const handleAnchorClick = (to) => {
    setMobileOpen(false)
    if (to.startsWith('/#')) {
      const id = to.slice(2)
      if (location.pathname !== '/') {
        navigate('/')
        setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
        }, 120)
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  return (
    <header className="site-header-wrap">
      {!isAuthenticated && (
        <div className="utility-bar">
          <div className="container utility-bar-inner">
            <span>Welcome to Nutrify — Precision Culinary Nutrition &amp; Daily Wellness</span>
            <div className="utility-bar-meta">
              <span>13+ Essential Micronutrients</span>
              <span>Real-Time Macro Tracking</span>
              <span>Role-Separated Experience</span>
            </div>
          </div>
        </div>
      )}

      <div className="container navbar">
        <Link to={isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/'} className="brand-logo">
          <div className="brand-crest">
            <UtensilsCrossed size={20} />
          </div>
          <div>
            <div className="brand-name">Nutrify</div>
            <div className="brand-tagline">Nourish • Track • Thrive</div>
          </div>
        </Link>

        <nav aria-label="Primary Navigation">
          <ul className="nav-links">
            {!isAuthenticated ? (
              publicLinks.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.to}
                    className="nav-link"
                    onClick={(e) => {
                      e.preventDefault()
                      handleAnchorClick(item.to)
                    }}
                  >
                    {item.label}
                  </a>
                </li>
              ))
            ) : isAdmin ? (
              <li>
                <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  Admin Portal
                </NavLink>
              </li>
            ) : (
              userLinks.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    {item.label}
                  </NavLink>
                </li>
              ))
            )}
          </ul>
        </nav>

        <div className="nav-actions nav-actions-desktop">
          {!isAuthenticated ? (
            <>
              <Link to="/auth?mode=login" className="btn btn-outline-gold btn-sm">
                Sign In
              </Link>
              <Link to="/auth?mode=register" className="btn btn-gold btn-sm">
                <Sparkles size={15} />
                Start Tracking
              </Link>
            </>
          ) : (
            <>
              <div className="user-chip" title={user?.email}>
                <span className="user-avatar-dot">
                  {(user?.name?.[0] || user?.email?.[0] || 'N').toUpperCase()}
                </span>
                <span>{user?.name || 'Member'}</span>
                {isAdmin ? (
                  <ShieldCheck size={14} style={{ color: 'var(--gold-light)' }} />
                ) : (
                  <Flame size={14} style={{ color: 'var(--gold-light)' }} />
                )}
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Logout
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24 }}
            className="mobile-drawer"
          >
            {!isAuthenticated ? (
              <>
                {publicLinks.map((item) => (
                  <a
                    key={item.label}
                    href={item.to}
                    className="mobile-drawer-link"
                    onClick={(e) => {
                      e.preventDefault()
                      handleAnchorClick(item.to)
                    }}
                  >
                    <span>{item.label}</span>
                    <ArrowRight size={15} />
                  </a>
                ))}
                <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                  <Link
                    to="/auth?mode=login"
                    className="btn btn-outline-gold"
                    style={{ flex: 1 }}
                    onClick={() => setMobileOpen(false)}
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/auth?mode=register"
                    className="btn btn-gold"
                    style={{ flex: 1 }}
                    onClick={() => setMobileOpen(false)}
                  >
                    Get Started
                  </Link>
                </div>
              </>
            ) : (
              <>
                {(isAdmin ? [{ label: 'Admin Portal', to: '/admin' }] : userLinks).map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `mobile-drawer-link ${isActive ? 'active' : ''}`}
                    onClick={() => setMobileOpen(false)}
                  >
                    <span>{item.label}</span>
                    <ArrowRight size={15} />
                  </NavLink>
                ))}
                <button type="button" className="btn btn-crimson" onClick={handleLogout} style={{ marginTop: 8 }}>
                  <LogOut size={16} />
                  Sign Out ({user?.name})
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
