import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight,
  Sparkles,
  Flame,
  ShieldCheck,
  Utensils,
  Activity,
  Award,
  CheckCircle2,
  Leaf,
  Clock,
  ChevronLeft,
  ChevronRight,
  Quote
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Reveal, PageTransition } from '../components/Reveal'
import AnimatedCounter from '../components/AnimatedCounter'
import { FALLBACK_FOOD_SVG } from '../utils/nutrition'
import './LandingPage.css'

const PREVIEW_DISHES = [
  {
    name: 'Tandoori Paneer Bowl',
    category: 'Indian Dishes',
    foodType: 'Vegetarian',
    calories: 320,
    protein: 22,
    carbs: 18,
    fats: 16,
    ribbon: 'Chef Highlight',
    image: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Golden Quinoa & Herb Pilaf',
    category: 'Grains',
    foodType: 'Vegetarian',
    calories: 245,
    protein: 9,
    carbs: 41,
    fats: 5,
    ribbon: 'Balanced Grain',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Spiced Grilled Salmon Fillet',
    category: 'Indian Dishes',
    foodType: 'Non-Vegetarian',
    calories: 360,
    protein: 34,
    carbs: 6,
    fats: 21,
    ribbon: 'High Protein',
    image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Saffron Fig & Berry Medley',
    category: 'Fruits',
    foodType: 'Vegetarian',
    calories: 140,
    protein: 3,
    carbs: 31,
    fats: 1,
    ribbon: 'Vitamin Rich',
    image: 'https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?auto=format&fit=crop&w=800&q=80'
  }
]

const TESTIMONIALS = [
  {
    quote:
      'Seeing all 13 nutrients scaled live per gram completely changed how I balance my traditional Indian meals and protein intake.',
    author: 'Aarav M.',
    role: 'Daily Wellness Member'
  },
  {
    quote:
      'The dark gold interface feels like a fine dining guide rather than a spreadsheet. Logging meals takes seconds and keeps my streak alive.',
    author: 'Priya S.',
    role: 'Nutrition Enthusiast'
  },
  {
    quote:
      'Managing the dish catalog and monitoring registered members from the dedicated Admin portal is crisp, structured, and effortless.',
    author: 'Rohan K.',
    role: 'Culinary Administrator'
  }
]

export default function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth()
  const [testimonialIdx, setTestimonialIdx] = useState(0)
  const [previewStart, setPreviewStart] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setTestimonialIdx((prev) => (prev + 1) % TESTIMONIALS.length)
    }, 5200)
    return () => clearInterval(id)
  }, [])

  const primaryDestination = isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/auth?mode=register'
  const secondaryDestination = isAuthenticated ? (isAdmin ? '/admin' : '/explore') : '/auth?mode=login'

  const rotatedPreview = PREVIEW_DISHES.map(
    (_, i) => PREVIEW_DISHES[(previewStart + i) % PREVIEW_DISHES.length]
  )

  return (
    <PageTransition className="landing-page">
      {/* HERO SECTION */}
      <section id="hero" className="hero-section">
        <div className="container hero-grid">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="eyebrow">
              <Sparkles size={14} />
              Culinary Nutrition &amp; Daily Precision
            </span>

            <h1 className="hero-title">
              Nourish Every Meal,
              <br />
              <span className="gold-text">Crafted Daily</span>
            </h1>

            <p className="hero-accent-line">
              Savor authentic flavors while mastering every macro &amp; micronutrient.
            </p>

            <p className="hero-copy">
              Discover curated dishes, explore complete 13-nutrient profiles from protein to iron,
              log your daily meals by date, and build sustainable streaks in one luxury platform.
            </p>

            <div className="hero-ctas">
              <Link to={primaryDestination} className="btn btn-crimson">
                <Flame size={17} />
                {isAuthenticated ? (isAdmin ? 'Open Admin Studio' : 'Open My Dashboard') : 'Start Tracking Free'}
              </Link>
              <Link to={secondaryDestination} className="btn btn-outline-gold">
                {isAuthenticated ? 'Browse Dish Vault' : 'Member Sign In'}
                <ArrowRight size={16} />
              </Link>
            </div>
          </motion.div>

          <motion.div
            className="hero-visual-wrap"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.72, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="hero-plate-frame">
              <img
                src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=85"
                alt="Artisanal nutrition bowl with vibrant greens, grains, and protein"
                onError={(e) => {
                  e.currentTarget.onerror = null
                  e.currentTarget.src = FALLBACK_FOOD_SVG
                }}
              />
              <div className="hero-plate-overlay" />

              <div className="hero-floating-pill float-slow">
                <Award size={16} style={{ color: 'var(--gold-light)' }} />
                <span>13+ Nutrients Measured</span>
              </div>

              <div className="hero-floating-stat">
                <span className="specialty-medallion" style={{ width: 40, height: 40 }}>
                  <Activity size={18} />
                </span>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.9rem', color: 'var(--gold-light)' }}>
                    Real-Time Meal Tracker
                  </strong>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    Calories • Protein • Vitamins • Minerals
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* 4-COLUMN SPECIALTIES STRIP */}
        <div className="container">
          <Reveal delay={0.12}>
            <div id="specialties" className="specialties-strip">
              <div className="specialty-item">
                <div className="specialty-medallion">
                  <Sparkles size={21} />
                </div>
                <div>
                  <h3>13+ Micronutrients</h3>
                  <p>Protein, fiber, vitamin C, calcium, iron &amp; more per dish.</p>
                </div>
              </div>
              <div className="specialty-item">
                <div className="specialty-medallion">
                  <Clock size={21} />
                </div>
                <div>
                  <h3>Instant Daily Sync</h3>
                  <p>Log quantities in seconds and inspect any calendar date.</p>
                </div>
              </div>
              <div className="specialty-item">
                <div className="specialty-medallion">
                  <Utensils size={21} />
                </div>
                <div>
                  <h3>Curated Dish Vault</h3>
                  <p>Indian classics, wholesome grains, fresh fruits &amp; greens.</p>
                </div>
              </div>
              <div className="specialty-item">
                <div className="specialty-medallion">
                  <ShieldCheck size={21} />
                </div>
                <div>
                  <h3>Role-Based Access</h3>
                  <p>Dedicated User tracker &amp; Admin culinary management.</p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CULINARY SHOWCASE PREVIEW (Reference 1 & 2 Card Carousel) */}
      <section id="showcase" className="landing-section">
        <div className="container">
          <Reveal>
            <div className="showcase-frame">
              <div className="section-header-row">
                <div>
                  <span className="eyebrow">Curated Highlights</span>
                  <h2 className="display-title" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', marginTop: 6 }}>
                    Loved by Mindful Eaters, Every Day
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: 4 }}>
                    Sample dishes from our culinary vault. Sign in to search and log live database recipes.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-outline-gold btn-sm"
                    onClick={() => setPreviewStart((p) => (p - 1 + PREVIEW_DISHES.length) % PREVIEW_DISHES.length)}
                    aria-label="Previous showcase dish"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-gold btn-sm"
                    onClick={() => setPreviewStart((p) => (p + 1) % PREVIEW_DISHES.length)}
                    aria-label="Next showcase dish"
                  >
                    <ChevronRight size={16} />
                  </button>
                  <Link to={primaryDestination} className="btn btn-gold btn-sm">
                    Explore Full Vault
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </div>

              <div className="showcase-grid">
                {rotatedPreview.map((dish) => (
                  <article key={dish.name} className="food-card">
                    <div className="food-card-media" style={{ cursor: 'default' }}>
                      <img
                        src={dish.image}
                        alt={dish.name}
                        className="food-card-img"
                        onError={(e) => {
                          e.currentTarget.onerror = null
                          e.currentTarget.src = FALLBACK_FOOD_SVG
                        }}
                      />
                      <div className="food-card-scrim" />
                      <div className="food-card-top-badges">
                        <span className="food-ribbon">
                          <Award size={12} />
                          {dish.ribbon}
                        </span>
                      </div>
                      <div className="food-card-bottom-meta">
                        <span className="food-cal-pill">
                          <Flame size={13} />
                          {dish.calories} kcal
                        </span>
                        <span
                          className={`badge ${
                            dish.foodType === 'Vegetarian' ? 'badge-veg' : 'badge-nonveg'
                          }`}
                        >
                          {dish.foodType === 'Vegetarian' ? 'Veg' : 'Non-Veg'}
                        </span>
                      </div>
                    </div>

                    <div className="food-card-body">
                      <span className="food-card-cat">{dish.category}</span>
                      <h3 className="food-card-title" style={{ cursor: 'default' }}>
                        {dish.name}
                      </h3>
                      <div className="food-macro-row">
                        <div className="food-macro-cell">
                          <strong>{dish.protein}g</strong>
                          <span>Protein</span>
                        </div>
                        <div className="food-macro-cell">
                          <strong>{dish.carbs}g</strong>
                          <span>Carbs</span>
                        </div>
                        <div className="food-macro-cell">
                          <strong>{dish.fats}g</strong>
                          <span>Fats</span>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </Reveal>

          {/* CRIMSON PROMO BANNER */}
          <Reveal delay={0.08}>
            <div className="promo-banner">
              <div>
                <span className="eyebrow" style={{ color: 'var(--gold-light)' }}>
                  Daily Wellness Ritual
                </span>
                <h2
                  className="display-title"
                  style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.6rem)', margin: '10px 0 12px' }}
                >
                  Elevate Your Plate With{' '}
                  <span className="gold-text">Effortless Macro Clarity</span>
                </h2>
                <p style={{ color: '#e9d8c3', maxWidth: 520, marginBottom: 22, fontSize: '0.96rem' }}>
                  Track daily calories, unlock real consistency streaks, and inspect every vitamin
                  and mineral across your favorite homemade and restaurant dishes.
                </p>
                <Link to={primaryDestination} className="btn btn-gold">
                  {isAuthenticated ? 'Go to Dashboard' : 'Join Nutrify Now'}
                  <ArrowRight size={16} />
                </Link>
              </div>

              <div className="promo-img-box">
                <img
                  src="https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80"
                  alt="Vibrant Indian culinary spread in warm brass bowls"
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = FALLBACK_FOOD_SVG
                  }}
                />
              </div>
            </div>
          </Reveal>

          {/* WARM CREAM CONTRAST SECTION (Reference 1) */}
          <Reveal delay={0.08}>
            <div id="benefits" className="cream-trust-card">
              <div style={{ textAlign: 'center' }}>
                <span className="eyebrow" style={{ color: '#8b5c1a' }}>
                  Why Choose Nutrify?
                </span>
                <h2
                  className="display-title"
                  style={{ fontSize: 'clamp(1.7rem, 3vw, 2.35rem)', color: '#23170f', marginTop: 6 }}
                >
                  Nutrition Intelligence You Can Trust
                </h2>
              </div>

              <div className="cream-trust-grid">
                <div className="cream-trust-item">
                  <span className="cream-icon-circle">
                    <Leaf size={20} />
                  </span>
                  <div>
                    <h4>Clean Categorization</h4>
                    <p>Filter seamlessly across Indian Dishes, Grains, Fruits, Vegetables, and Veg/Non-Veg.</p>
                  </div>
                </div>
                <div className="cream-trust-item">
                  <span className="cream-icon-circle">
                    <Flame size={20} />
                  </span>
                  <div>
                    <h4>Portion-Scaled Math</h4>
                    <p>Enter any gram or serving size and watch all 13 nutrient metrics scale instantly.</p>
                  </div>
                </div>
                <div className="cream-trust-item">
                  <span className="cream-icon-circle">
                    <Activity size={20} />
                  </span>
                  <div>
                    <h4>7-Day Progress Charts</h4>
                    <p>Visualize weekly intake trends and maintain real logging streaks over time.</p>
                  </div>
                </div>
                <div className="cream-trust-item">
                  <span className="cream-icon-circle">
                    <ShieldCheck size={20} />
                  </span>
                  <div>
                    <h4>Dedicated Portals</h4>
                    <p>Clean separation between personal food tracking and Admin catalog governance.</p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* SPLIT CREAM FEATURE CARD */}
          <Reveal delay={0.08}>
            <div className="cream-split-card">
              <div className="cream-split-img">
                <img
                  src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80"
                  alt="Prepared gourmet nutritious meal platter"
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = FALLBACK_FOOD_SVG
                  }}
                />
              </div>

              <div>
                <span className="eyebrow" style={{ color: '#8b5c1a' }}>
                  Tailored Wellness Experience
                </span>
                <h2
                  className="display-title"
                  style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.25rem)', color: '#23170f', margin: '8px 0 12px' }}
                >
                  Planning Your Health Goals? We’ve Got You Covered!
                </h2>
                <p style={{ color: '#664e3d', fontSize: '0.95rem' }}>
                  From calculating your personalized daily calorie target using height, weight, and
                  age to tracking micronutrients and saving favorite recipes, everything lives in one
                  refined space.
                </p>

                <ul className="cream-checklist">
                  <li>
                    <CheckCircle2 size={17} style={{ color: '#a9772a' }} />
                    BMR &amp; BMI Insights
                  </li>
                  <li>
                    <CheckCircle2 size={17} style={{ color: '#a9772a' }} />
                    Recipe of the Day
                  </li>
                  <li>
                    <CheckCircle2 size={17} style={{ color: '#a9772a' }} />
                    Live Date-Based History
                  </li>
                  <li>
                    <CheckCircle2 size={17} style={{ color: '#a9772a' }} />
                    Admin Dish Publishing
                  </li>
                </ul>

                <Link to={primaryDestination} className="btn btn-crimson">
                  {isAuthenticated ? 'Continue Your Journey' : 'Create Your Account'}
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </Reveal>

          {/* FRAMED ANIMATED STATS BAR (Reference 2) */}
          <Reveal delay={0.08}>
            <div className="stats-bar-frame">
              <div className="ornamental-heading">
                <span className="eyebrow">Platform Precision</span>
              </div>
              <h2 className="display-title" style={{ textAlign: 'center', fontSize: '1.85rem' }}>
                Designed for Daily Consistency
              </h2>

              <div className="stats-bar-grid">
                <div className="stat-ring-item">
                  <span className="stat-ring-icon">
                    <Sparkles size={22} />
                  </span>
                  <div>
                    <div className="stat-ring-value">
                      <AnimatedCounter value={13} suffix="+" />
                    </div>
                    <div className="stat-ring-label">Tracked Nutrients</div>
                  </div>
                </div>
                <div className="stat-ring-item">
                  <span className="stat-ring-icon">
                    <ShieldCheck size={22} />
                  </span>
                  <div>
                    <div className="stat-ring-value">
                      <AnimatedCounter value={100} suffix="%" />
                    </div>
                    <div className="stat-ring-label">JWT Secured Routes</div>
                  </div>
                </div>
                <div className="stat-ring-item">
                  <span className="stat-ring-icon">
                    <Activity size={22} />
                  </span>
                  <div>
                    <div className="stat-ring-value">
                      <AnimatedCounter value={7} suffix=" Days" />
                    </div>
                    <div className="stat-ring-label">Weekly Intake Charts</div>
                  </div>
                </div>
                <div className="stat-ring-item">
                  <span className="stat-ring-icon">
                    <Utensils size={22} />
                  </span>
                  <div>
                    <div className="stat-ring-value">
                      <AnimatedCounter value={2} />
                    </div>
                    <div className="stat-ring-label">Dedicated Role Portals</div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* TESTIMONIALS & QUICK START ROW (Reference 2) */}
          <Reveal delay={0.08}>
            <div id="testimonials" className="dual-bottom-grid">
              <div className="luxury-frame testimonial-box">
                <Quote size={26} style={{ color: 'var(--gold-primary)', opacity: 0.65 }} />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={testimonialIdx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    style={{ marginTop: 12 }}
                  >
                    <p style={{ fontSize: '1.05rem', color: 'var(--text-primary)', lineHeight: 1.55 }}>
                      “{TESTIMONIALS[testimonialIdx].quote}”
                    </p>
                    <p style={{ marginTop: 12, fontSize: '0.84rem', color: 'var(--gold-light)', fontWeight: 600 }}>
                      — {TESTIMONIALS[testimonialIdx].author} •{' '}
                      <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                        {TESTIMONIALS[testimonialIdx].role}
                      </span>
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="testimonial-dots">
                  {TESTIMONIALS.map((item, idx) => (
                    <button
                      key={item.author}
                      type="button"
                      className={`testimonial-dot ${idx === testimonialIdx ? 'active' : ''}`}
                      onClick={() => setTestimonialIdx(idx)}
                      aria-label={`View testimonial ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>

              <div
                className="luxury-frame testimonial-box"
                style={{
                  background:
                    'radial-gradient(circle at 85% 20%, rgba(216, 168, 88, 0.16), transparent 55%), linear-gradient(180deg, #1b140e 0%, #100b08 100%)'
                }}
              >
                <div>
                  <span className="eyebrow">Ready To Begin?</span>
                  <h3 className="display-title" style={{ fontSize: '1.65rem', margin: '10px 0 8px' }}>
                    Your Nutrition Vault Awaits
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    Sign in as a Member to log meals and hit weekly calorie targets, or sign in as
                    an Admin to curate dishes and oversee registered users.
                  </p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 22 }}>
                  <Link to="/auth?mode=register" className="btn btn-gold">
                    Create Account
                    <ArrowRight size={16} />
                  </Link>
                  <Link to="/auth?mode=login" className="btn btn-outline-gold">
                    Sign In
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </PageTransition>
  )
}
