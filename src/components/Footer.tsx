import { Link } from 'react-router-dom'
import Logo from './Logo'
import { NAV_LINKS } from './Navbar'

export default function Footer() {
  return (
    <footer className="relative mt-32 border-t border-white/[0.06]">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
            An interactive museum of the universe. Values are rounded published estimates; distances, masses and sizes of faraway objects often carry
            large uncertainties and are revised as new measurements arrive.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-2 text-sm">
          {NAV_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="text-muted transition hover:text-starlight">
              {l.label}
            </Link>
          ))}
          <Link to="/explorer" className="text-ice">
            Universe Explorer
          </Link>
        </nav>
        <div className="text-sm text-muted">
          <p className="eyebrow mb-3">Keyboard</p>
          <p>
            <kbd className="rounded border border-white/15 px-1.5 text-xs">/</kbd> search
          </p>
          <p className="mt-6 text-xs text-muted/60">Pronunciation uses your browser’s built-in English voice.</p>
        </div>
      </div>
    </footer>
  )
}
