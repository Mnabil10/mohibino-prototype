import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { readMode } from './live/config'

// Demo or live is fixed at build time (VITE_APP_MODE). The comparison below is replaced by a
// constant when building, so a live build contains no demo code or fictional data at all, and a
// demo build contains no API client.
const config = readMode()
const App =
  import.meta.env.VITE_APP_MODE === 'live'
    ? lazy(() => import('./live/LiveApp').then((m) => ({ default: () => <m.default apiUrl={config.apiUrl} problem={config.problem} /> })))
    : lazy(() => import('./App.tsx'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <App />
    </Suspense>
  </StrictMode>,
)
