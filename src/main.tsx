import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { toast, Toaster } from 'sonner'
import { setWriteErrorHandler } from './api/errors'
import './index.css'
import { applyTheme } from './lib/theme'
import { router } from './routes'
import { usePrefs } from './state/prefs'
import { bootApp } from './state/sync'

// The undo row takes the gap reserved above the target mode thumb zone:
// bottom margin (16 px or the safe area) + «Al carro» 68 + 12 + «Saltar/No hay» 56 + 8 of air.
const TOAST_OFFSET = { bottom: 'calc(max(16px, env(safe-area-inset-bottom, 0px)) + 144px)' }

// If the server rejects a write fired without waiting, a message says so.
setWriteErrorHandler((message) => toast.error(message, { id: 'write-error' }))
void bootApp()

// The theme is applied right at startup (index.html applies it early so it does not flicker) and when it changes.
applyTheme(usePrefs.getState())
usePrefs.subscribe((prefs, previous) => {
  if (prefs.theme !== previous.theme || prefs.contrast !== previous.contrast) applyTheme(prefs)
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
    <Toaster
      position="bottom-center"
      containerAriaLabel="Avisos"
      visibleToasts={1}
      offset={TOAST_OFFSET}
      mobileOffset={{ ...TOAST_OFFSET, left: '16px', right: '16px' }}
    />
  </StrictMode>,
)
