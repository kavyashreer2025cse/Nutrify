import { AnimatePresence, motion } from 'framer-motion'

const CONFETTI_ITEMS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  x: (i - 8.5) * 24 + (i % 3) * 8,
  y: -70 - (i % 4) * 32,
  rotate: (i % 2 === 0 ? 1 : -1) * (90 + i * 22),
  color: i % 3 === 0 ? '#f2d594' : i % 3 === 1 ? '#44c085' : '#d8a858',
  size: i % 2 === 0 ? 8 : 6
}))

export default function CelebrationBurst({ active }) {
  return (
    <AnimatePresence>
      {active && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 9998,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {CONFETTI_ITEMS.map((piece) => (
            <motion.span
              key={piece.id}
              initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
              animate={{
                opacity: [1, 1, 0],
                x: piece.x * 1.4,
                y: [0, piece.y, piece.y + 180],
                scale: [0.6, 1.1, 0.7],
                rotate: piece.rotate
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.35, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: 'absolute',
                width: piece.size,
                height: piece.size * 1.4,
                borderRadius: 3,
                backgroundColor: piece.color,
                boxShadow: '0 0 10px rgba(216, 168, 88, 0.45)'
              }}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  )
}
