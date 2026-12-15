import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// All pages call http://localhost:5000. In production, set VITE_API_URL and this
// redirects every API call to the deployed backend without editing each page.
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')
const originalFetch = window.fetch.bind(window)

window.fetch = (input, init) =>
  originalFetch(
    typeof input === 'string' ? input.replace('http://localhost:5000', API_URL) : input,
    init
  )

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)