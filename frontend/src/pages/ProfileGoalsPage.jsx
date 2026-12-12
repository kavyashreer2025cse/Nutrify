import { useEffect, useState } from 'react'
import { Award, CheckCircle2, Flame, Save, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useUserNutritionData } from '../hooks/useUserNutritionData'
import { useUserPrefs } from '../context/UserPrefsContext'
import { useToast } from '../context/ToastContext'
import { PageTransition, Reveal } from '../components/Reveal'
import { computeBmi } from '../utils/nutrition'
import './UserDashboard.css'

export default function ProfileGoalsPage() {
  const toast = useToast()
  const { updateProfile } = useAuth()
  const {
    user,
    analytics,
    achievements,
    calorieTarget,
    proteinTarget,
    carbsTarget,
    fatsTarget,
    weeklyDaysGoal
  } = useUserNutritionData()
  const { updateTargets } = useUserPrefs()

  const [form, setForm] = useState({
    calorieTarget,
    proteinTarget,
    carbsTarget,
    fatsTarget,
    weeklyDaysGoal
  })

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    age: user?.age ?? '',
    height: user?.height ?? '',
    weight: user?.weight ?? ''
  })
  const [savingProfile, setSavingProfile] = useState(false)

  useEffect(() => {
    setForm({
      calorieTarget,
      proteinTarget,
      carbsTarget,
      fatsTarget,
      weeklyDaysGoal
    })
  }, [calorieTarget, proteinTarget, carbsTarget, fatsTarget, weeklyDaysGoal])

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        age: user.age ?? '',
        height: user.height ?? '',
        weight: user.weight ?? ''
      })
    }
  }, [user])

  const bmi = computeBmi(user)

  const handleSave = (e) => {
    e.preventDefault()
    if (Number(form.calorieTarget) < 800) {
      toast.error('Daily calorie target should be at least 800 kcal.')
      return
    }
    updateTargets(form)
    toast.success('Your daily & weekly nutrition goals have been updated.')
  }

  const handleProfileSave = async (e) => {
    e.preventDefault()
    if (!profileForm.name.trim() || profileForm.name.trim().length < 3) {
      toast.error('Name must be at least 3 characters.')
      return
    }
    const ageNum = Number(profileForm.age)
    const heightNum = Number(profileForm.height)
    const weightNum = Number(profileForm.weight)
    if (!Number.isFinite(ageNum) || ageNum < 10) {
      toast.error('Age must be at least 10 years.')
      return
    }
    if (!Number.isFinite(heightNum) || heightNum <= 0 || !Number.isFinite(weightNum) || weightNum <= 0) {
      toast.error('Please enter valid positive height and weight values.')
      return
    }

    try {
      setSavingProfile(true)
      await updateProfile({
        name: profileForm.name.trim(),
        age: ageNum,
        height: heightNum,
        weight: weightNum
      })
      toast.success('Your account profile has been saved.')
    } catch (err) {
      toast.error(err.message || 'Unable to update profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  return (
    <PageTransition className="user-page">
      <div className="container">
        <div className="section-header-row">
          <div>
            <span className="eyebrow">Member Identity &amp; Targets</span>
            <h1 className="display-title" style={{ fontSize: 'clamp(1.85rem, 3vw, 2.45rem)', marginTop: 6 }}>
              Profile &amp; Wellness Goals
            </h1>
          </div>
        </div>

        <div className="dash-main-grid">
          <Reveal className="luxury-frame dash-panel">
            <div className="panel-head">
              <div>
                <span className="eyebrow">Account Profile</span>
                <h2 className="display-title" style={{ fontSize: '1.4rem', marginTop: 4 }}>
                  {user?.name || 'Member'}
                </h2>
              </div>
              <span className="badge badge-gold">
                <User size={12} /> {user?.role}
              </span>
            </div>

            <div className="nutrient-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: 18 }}>
              <div className="nutrient-tile">
                <span>Email</span>
                <strong style={{ fontSize: '0.92rem', wordBreak: 'break-all' }}>{user?.email || '—'}</strong>
              </div>
              <div className="nutrient-tile">
                <span>Body Mass Index</span>
                <strong>{bmi ? `${bmi.value} (${bmi.status})` : 'Needs height & weight'}</strong>
              </div>
              <div className="nutrient-tile">
                <span>Active Logging Streak</span>
                <strong>{analytics.streak} Days</strong>
              </div>
              <div className="nutrient-tile">
                <span>Total Meals Logged</span>
                <strong>{analytics.totalMealsLogged}</strong>
              </div>
            </div>

            <form onSubmit={handleProfileSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-name">Full Name</label>
                  <input
                    id="prof-name"
                    type="text"
                    className="form-input"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-age">Age (yrs)</label>
                  <input
                    id="prof-age"
                    type="number"
                    min="10"
                    max="120"
                    className="form-input"
                    value={profileForm.age}
                    onChange={(e) => setProfileForm({ ...profileForm, age: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-height">Height (cm)</label>
                  <input
                    id="prof-height"
                    type="number"
                    min="50"
                    step="any"
                    className="form-input"
                    value={profileForm.height}
                    onChange={(e) => setProfileForm({ ...profileForm, height: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-weight">Weight (kg)</label>
                  <input
                    id="prof-weight"
                    type="number"
                    min="20"
                    step="any"
                    className="form-input"
                    value={profileForm.weight}
                    onChange={(e) => setProfileForm({ ...profileForm, weight: e.target.value })}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-outline-gold" disabled={savingProfile}>
                <Save size={16} />
                {savingProfile ? 'Saving Profile...' : 'Save Body Profile'}
              </button>
            </form>
          </Reveal>

          <Reveal delay={0.08} className="luxury-frame dash-panel">
            <div className="panel-head">
              <div>
                <span className="eyebrow">
                  <Flame size={13} /> Custom Targets
                </span>
                <h2 className="display-title" style={{ fontSize: '1.4rem', marginTop: 4 }}>
                  Adjust Daily &amp; Weekly Goals
                </h2>
              </div>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="goal-cal">Daily Calories (kcal)</label>
                  <input
                    id="goal-cal"
                    type="number"
                    min="800"
                    max="6000"
                    className="form-input"
                    value={form.calorieTarget}
                    onChange={(e) => setForm({ ...form, calorieTarget: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="goal-protein">Protein Target (g)</label>
                  <input
                    id="goal-protein"
                    type="number"
                    min="20"
                    max="400"
                    className="form-input"
                    value={form.proteinTarget}
                    onChange={(e) => setForm({ ...form, proteinTarget: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="goal-carbs">Carbs Target (g)</label>
                  <input
                    id="goal-carbs"
                    type="number"
                    min="20"
                    max="600"
                    className="form-input"
                    value={form.carbsTarget}
                    onChange={(e) => setForm({ ...form, carbsTarget: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="goal-fats">Fats Target (g)</label>
                  <input
                    id="goal-fats"
                    type="number"
                    min="10"
                    max="250"
                    className="form-input"
                    value={form.fatsTarget}
                    onChange={(e) => setForm({ ...form, fatsTarget: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="goal-weekly">Weekly Active Days Goal (1-7)</label>
                <input
                  id="goal-weekly"
                  type="number"
                  min="1"
                  max="7"
                  className="form-input"
                  value={form.weeklyDaysGoal}
                  onChange={(e) => setForm({ ...form, weeklyDaysGoal: e.target.value })}
                />
              </div>

              <button type="submit" className="btn btn-gold">
                <Save size={16} />
                Save Nutrition Goals
              </button>
            </form>
          </Reveal>
        </div>

        <Reveal className="luxury-frame dash-panel">
          <div className="panel-head">
            <div>
              <span className="eyebrow">Earned Milestones</span>
              <h2 className="display-title" style={{ fontSize: '1.45rem', marginTop: 4 }}>
                Your Cooking &amp; Tracking Achievements
              </h2>
            </div>
          </div>

          <div className="achievements-grid">
            {achievements.map((ach) => (
              <div key={ach.id} className={`achievement-card ${ach.unlocked ? 'unlocked' : ''}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Award size={18} style={{ color: ach.unlocked ? 'var(--gold-light)' : 'var(--text-muted)' }} />
                  {ach.unlocked && <CheckCircle2 size={16} style={{ color: 'var(--emerald)' }} />}
                </div>
                <strong style={{ display: 'block', marginBottom: 4 }}>{ach.title}</strong>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>{ach.description}</p>
                <span style={{ fontSize: '0.76rem', color: 'var(--gold-light)' }}>
                  Progress: {ach.progress} / {ach.target}
                </span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </PageTransition>
  )
}
