import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import MurtiPreview from './dev/MurtiPreview.tsx'
import { currentRoute } from './lib/env'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {import.meta.env.DEV && currentRoute() === 'murti' ? <MurtiPreview /> : <App />}
  </StrictMode>,
)
