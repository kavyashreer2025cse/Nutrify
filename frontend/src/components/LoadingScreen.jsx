import { motion } from 'framer-motion'
import { UtensilsCrossed } from 'lucide-react'

export default function LoadingScreen({ label = 'Preparing your culinary nutrition experience...' }) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
        style={{ position: 'relative', display: 'grid', placeItems: 'center' }}
      >
        <div className="gold-spinner" />
        <UtensilsCrossed
          size={18}
          style={{ position: 'absolute', color: 'var(--gold-light)' }}
        />
      </motion.div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem', letterSpacing: '0.02em' }}>
        {label}
      </p>
    </div>
  )
}
