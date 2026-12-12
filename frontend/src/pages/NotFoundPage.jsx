import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { PageTransition } from '../components/Reveal'

export default function NotFoundPage() {
  return (
    <PageTransition className="container" >
      <div className="empty-state" style={{ margin: '64px auto', maxWidth: 560 }}>
        <div className="empty-state-icon">
          <Compass size={26} />
        </div>
        <h1 className="display-title" style={{ fontSize: '2rem', marginBottom: 8 }}>
          Page Not Found
        </h1>
        <p>The page you’re looking for doesn’t exist or has moved.</p>
        <Link to="/" className="btn btn-gold">
          Return Home
        </Link>
      </div>
    </PageTransition>
  )
}
