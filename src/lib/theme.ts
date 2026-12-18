/** Tema de la app: claro, oscuro o el del sistema, y el alto contraste aparte. */

export type Theme = 'system' | 'light' | 'dark'

export interface ThemePrefs {
  theme: Theme
  contrast: boolean
}

/** Atributos de `<html>` que activan el tema (el CSS los lee en `index.css`). */
export function themeAttributes({ theme, contrast }: ThemePrefs): {
  theme: 'light' | 'dark' | null
  contrast: 'high' | null
} {
  return {
    theme: theme === 'system' ? null : theme,
    contrast: contrast ? 'high' : null,
  }
}

export function applyTheme(prefs: ThemePrefs, root: HTMLElement = document.documentElement): void {
  const attrs = themeAttributes(prefs)
  for (const [name, value] of Object.entries(attrs)) {
    if (value) root.dataset[name] = value
    else delete root.dataset[name]
  }
  syncBrowserColor(root)
}

/**
 * El color de la barra del navegador sigue al fondo elegido. Sin elección
 * manual vuelven a mandar las dos etiquetas con `media` de `index.html`.
 */
function syncBrowserColor(root: HTMLElement): void {
  const id = 'theme-color-override'
  const manual = root.dataset.theme !== undefined || root.dataset.contrast !== undefined
  let meta = document.getElementById(id) as HTMLMetaElement | null
  if (!manual) {
    meta?.remove()
    return
  }
  if (!meta) {
    meta = document.createElement('meta')
    meta.id = id
    meta.name = 'theme-color'
    document.head.append(meta)
  }
  meta.content = getComputedStyle(root).getPropertyValue('--c-concourse').trim() || '#eef0ec'
}
