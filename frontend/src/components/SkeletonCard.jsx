export function SkeletonFoodCard() {
  return (
    <div
      className="luxury-frame"
      style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}
      aria-hidden="true"
    >
      <div className="skeleton" style={{ height: 175, borderRadius: 14 }} />
      <div className="skeleton" style={{ height: 18, width: '68%' }} />
      <div className="skeleton" style={{ height: 13, width: '44%' }} />
      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
        <div className="skeleton" style={{ height: 28, flex: 1 }} />
        <div className="skeleton" style={{ height: 28, flex: 1 }} />
      </div>
      <div className="skeleton" style={{ height: 38, borderRadius: 999, marginTop: 4 }} />
    </div>
  )
}

export function SkeletonStatCard() {
  return (
    <div
      className="luxury-frame"
      style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}
      aria-hidden="true"
    >
      <div className="skeleton" style={{ height: 14, width: '50%' }} />
      <div className="skeleton" style={{ height: 32, width: '38%' }} />
      <div className="skeleton" style={{ height: 12, width: '75%' }} />
    </div>
  )
}
