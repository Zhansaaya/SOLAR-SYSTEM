import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-6 pt-24 text-center">
      <p className="eyebrow">Signal lost · 404</p>
      <h1 className="mt-6 font-display text-6xl font-light text-starlight sm:text-8xl">Lost in space</h1>
      <p className="mt-5 max-w-md text-muted">This region of the universe hasn’t been charted yet.</p>
      <Link to="/" className="mt-10 rounded-full px-7 py-3 font-display text-sm text-starlight ring-1 ring-white/20 hover:ring-ice/60">
        Return home
      </Link>
    </div>
  )
}
