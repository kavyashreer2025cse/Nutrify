import { Link } from 'react-router-dom'
import { UtensilsCrossed, ShieldCheck, Activity, Sparkles, Compass } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './Footer.css'

export default function Footer() {
  const { isAuthenticated, isAdmin } = useAuth()

  return (
    <footer className="site-footer">
      <div className="footer-highlight-strip">
        <div className="container footer-highlight-grid">
          <div className="footer-highlight-item">
            <span className="footer-highlight-icon">
              <Sparkles size={18} />
            </span>
            <div>
              <strong>13+ Nutrient Metrics</strong>
              <span>Macros, vitamins &amp; minerals</span>
            </div>
          </div>
          <div className="footer-highlight-item">
            <span className="footer-highlight-icon">
              <Activity size={18} />
            </span>
            <div>
              <strong>Real-Time Daily Log</strong>
              <span>Synced with your nutrition vault</span>
            </div>
          </div>
          <div className="footer-highlight-item">
            <span className="footer-highlight-icon">
              <ShieldCheck size={18} />
            </span>
            <div>
              <strong>Verified Role Access</strong>
              <span>Dedicated User &amp; Admin portals</span>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Link
              to={isAuthenticated ? (isAdmin ? '/admin' : '/tracker') : '/auth?mode=register'}
              className="btn btn-gold btn-sm"
            >
              <Compass size={15} />
              {isAuthenticated ? (isAdmin ? 'Open Admin Portal' : 'Log Today’s Meal') : 'Create Free Account'}
            </Link>
          </div>
        </div>
      </div>

      <div className="container footer-main-grid">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <span className="brand-crest">
              <UtensilsCrossed size={18} />
            </span>
            <div>
              <div className="brand-name" style={{ fontSize: '1.3rem' }}>Nutrify</div>
              <div className="brand-tagline">Culinary Nutrition Platform</div>
            </div>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', maxWidth: 320 }}>
            Crafted for mindful eaters and culinary curators. Discover balanced dishes, track 13+ essential
            nutrients daily, and build lasting wellness streaks.
          </p>
        </div>

        <div className="footer-col">
          <h4>Platform</h4>
          <ul className="footer-links-list">
            <li><Link to="/">Home Showcase</Link></li>
            <li><Link to="/auth?mode=login">Member Sign In</Link></li>
            <li><Link to="/auth?mode=register">Create Account</Link></li>
            {isAuthenticated && !isAdmin && (
              <>
                <li><Link to="/dashboard">User Dashboard</Link></li>
                <li><Link to="/explore">Recipe Explorer</Link></li>
              </>
            )}
          </ul>
        </div>

        <div className="footer-col">
          <h4>Nutrition Pillars</h4>
          <ul className="footer-links-list">
            <li><span>Indian Dishes &amp; Classics</span></li>
            <li><span>Wholesome Grains</span></li>
            <li><span>Fresh Fruits &amp; Greens</span></li>
            <li><span>Macro &amp; Mineral Insights</span></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Account &amp; Support</h4>
          <ul className="footer-links-list">
            <li><span>JWT Protected Sessions</span></li>
            <li><span>Vegetarian &amp; Non-Veg Filters</span></li>
            <li><span>BMR &amp; Calorie Target Calculator</span></li>
            <li><span>Daily &amp; Weekly Progress Charts</span></li>
          </ul>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Nutrify. All Rights Reserved.</span>
        <span>Crafted with balanced macros &amp; precision culinary care.</span>
      </div>
    </footer>
  )
}
