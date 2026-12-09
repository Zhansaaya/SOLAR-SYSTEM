import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import GalaxyBackground from './background/GalaxyBackground'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import PageTransition from './components/PageTransition'
import Home from './pages/Home'
import CategoryPage from './pages/CategoryPage'
import ObjectPage from './pages/ObjectPage'
import FavoritesPage from './pages/FavoritesPage'
import SearchPage from './pages/SearchPage'
import NotFound from './pages/NotFound'

// Three.js is only downloaded when the explorer is opened
const ExplorerPage = lazy(() => import('./explorer/ExplorerPage'))
const SolarExplorerPage = lazy(() => import('./solar/SolarExplorerPage'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

function SiteLayout() {
  const location = useLocation()
  return (
    <>
      <GalaxyBackground />
      <Navbar />
      <AnimatePresence mode="wait">
        <PageTransition key={location.pathname}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/stars" element={<CategoryPage category="star" />} />
            <Route path="/planets" element={<CategoryPage category="planet" />} />
            <Route path="/moons" element={<CategoryPage category="moon" />} />
            <Route path="/galaxies" element={<CategoryPage category="galaxy" />} />
            <Route path="/constellations" element={<CategoryPage category="constellation" />} />
            <Route path="/cosmic" element={<CategoryPage category="cosmic" />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/object/:id" element={<ObjectPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Footer />
        </PageTransition>
      </AnimatePresence>
    </>
  )
}

function ExplorerLoading() {
  return (
    <div className="fixed inset-0 grid place-items-center bg-void">
      <div className="flex flex-col items-center gap-5">
        <div className="h-14 w-14 animate-spin rounded-full border border-white/10 border-t-ice" />
        <p className="eyebrow">Charting the universe…</p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ScrollToTop />
      <Routes>
        <Route
          path="/explorer"
          element={
            <Suspense fallback={<ExplorerLoading />}>
              <ExplorerPage />
            </Suspense>
          }
        />
        <Route
          path="/solar"
          element={
            <Suspense fallback={<ExplorerLoading />}>
              <SolarExplorerPage />
            </Suspense>
          }
        />
        <Route path="/*" element={<SiteLayout />} />
      </Routes>
    </MotionConfig>
  )
}
