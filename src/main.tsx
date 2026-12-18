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

// La fila de deshacer ocupa el hueco reservado sobre la zona del pulgar del Modo Objetivo:
// margen inferior (16 px o la zona segura) + «Al carro» 68 + 12 + «Saltar/No hay» 56 + 8 de aire.
const TOAST_OFFSET = { bottom: 'calc(max(16px, env(safe-area-inset-bottom, 0px)) + 144px)' }

// Si el servidor rechaza una escritura lanzada sin esperar, se avisa con un mensaje.
setWriteErrorHandler((message) => toast.error(message, { id: 'write-error' }))
void bootApp()

// El tema se aplica ya al arrancar (index.html lo adelanta para que no parpadee) y al cambiarlo.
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
