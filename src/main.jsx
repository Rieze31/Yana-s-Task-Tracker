import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App.jsx'
import './index.css'
import './theme'

function Application() {
  const [updateReady, setUpdateReady] = useState(false)
  useEffect(() => {
    if (import.meta.env.PROD) registerSW({ immediate: true, onNeedReload: () => setUpdateReady(true) })
  }, [])
  return <>
    {updateReady && <div role="status" className="fixed inset-x-0 top-0 z-[100] flex flex-wrap items-center justify-center gap-3 bg-surface p-3 text-cream shadow-lg">
      <span>A new version is ready.</span>
      <button className="btn-primary" onClick={() => window.location.reload()}>Refresh app</button>
      <button className="btn-ghost" onClick={() => setUpdateReady(false)}>Later</button>
    </div>}
    <App />
  </>
}

createRoot(document.getElementById('root')).render(<Application />)
