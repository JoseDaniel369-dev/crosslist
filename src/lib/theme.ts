/** App theme: light, dark or the system one, with high contrast separate. */

export type Theme = 'system' | 'light' | 'dark'

export interface ThemePrefs {
  theme: Theme
  contrast: boolean
}

/** `<html>` attributes that turn the theme on (the CSS reads them in `index.css`). */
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
 * The browser bar color follows the chosen background. Without a manual
 * choice, the two tags with `media` in `index.html` rule again.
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
