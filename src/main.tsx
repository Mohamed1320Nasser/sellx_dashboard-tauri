import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Initialize Tauri bridge BEFORE anything else — injects window.printerAPI etc.
import './services/tauriBridge'
// fonts are bundled with the app (no Google request), so offline mode and the desktop app look the same
import '@fontsource/almarai/300.css'
import '@fontsource/almarai/400.css'
import '@fontsource/almarai/700.css'
import '@fontsource/almarai/800.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/inter/800.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-mono/600.css'
import './index.css'
import './styles/receipt.css' // Receipt styles for printing
import App from './App.tsx'

// Debug logging is for development: production keeps warnings and errors only
if (import.meta.env.PROD) {
  console.log = () => {}
  console.debug = () => {}
}

// An uncaught error is logged; the screen is replaced only when the app never managed to render
// (a blank window on the desktop app), never on top of a working page
window.addEventListener('error', (e) => {
  console.error('[uncaught]', e.error || e.message)
  const root = document.getElementById('root')
  if (root && root.childElementCount === 0) {
    root.innerHTML = '<div dir="rtl" style="font-family:system-ui;padding:40px;text-align:center;color:#374151">' +
      '<h2 style="font-size:18px;margin-bottom:8px">تعذر تشغيل التطبيق</h2>' +
      '<p style="font-size:14px;margin-bottom:16px">أعد تحميل الصفحة، وإن تكرر أبلغ الدعم.</p>' +
      '<button onclick="location.reload()" style="background:#059669;color:#fff;border:0;border-radius:8px;padding:8px 16px;cursor:pointer">إعادة التحميل</button></div>'
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
