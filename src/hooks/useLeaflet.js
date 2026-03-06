import { useEffect, useState } from 'react'

// Safe Leaflet loader - ensures L is defined before use
let leafletPromise = null

function loadLeaflet() {
  if (leafletPromise) return leafletPromise
  leafletPromise = new Promise((resolve, reject) => {
    if (window.L) { resolve(window.L); return }
    const existing = document.querySelector('script[data-leaflet]')
    if (existing) {
      existing.addEventListener('load', () => resolve(window.L))
      existing.addEventListener('error', reject)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.setAttribute('data-leaflet', 'true')
    script.onload = () => resolve(window.L)
    script.onerror = reject
    document.head.appendChild(script)
  })
  return leafletPromise
}

export function useLeaflet() {
  const [L, setL] = useState(() => window.L || null)
  useEffect(() => {
    if (!window.L) {
      loadLeaflet().then(setL).catch(console.error)
    }
  }, [])
  return L
}
