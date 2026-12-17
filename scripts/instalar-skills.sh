#!/usr/bin/env bash
# Instala las skills de Claude Code que usa CrossList (ver la tabla de CLAUDE.md).
# Son globales (~/.claude/skills), así que hay que ejecutarlo una vez en cada ordenador.
# En Windows, ejecútalo desde Git Bash:  bash scripts/instalar-skills.sh
set -euo pipefail

add() {
  local repo="$1"
  shift
  for skill in "$@"; do
    echo "→ $repo · $skill"
    npx -y skills add "$repo" -g -a claude-code -s "$skill" -y
  done
}

# Movimiento, gestos, sensación nativa y toasts (Emil Kowalski)
add emilkowalski/skills \
  animate apple-design ask-sonner emil-design-eng fix-layout-shift gestures mobile-native review-animations

# Color, tipografía, layout, accesibilidad y auditoría de interfaz (Jakub Krehel)
add jakubkrehel/skills \
  better-accessibility better-colors better-interface better-layout better-typography viewport-audit

# React, composición y guías de interfaz web (Vercel)
add vercel-labs/agent-skills \
  vercel-composition-patterns vercel-react-best-practices web-design-guidelines
add vercel-labs/skills find-skills

# Paletas y guías UX (necesita Python 3: en Windows se ejecuta con `py -3`)
add nextlevelbuilder/ui-ux-pro-max-skill ui-ux-pro-max

# Firebase. OJO: NO instalar `firebase-basics` (se desinstaló a propósito: pide
# auto-actualizarse e instalar plugins/MCP; Snyk la marcó como CRÍTICA).
add firebase/agent-skills \
  firebase-auth-basics firebase-firestore firebase-hosting-basics firebase-security-rules-auditor firestore-rules-creation

# Navegador para capturas y verificación visual (se usa con `npx playwright cli …`)
add microsoft/playwright-cli playwright-cli

# Dirección de diseño, críticas y auditorías. Instala la skill y su hook de diseño.
echo "→ impeccable"
npx -y impeccable install

echo
echo "Listo. Abre Claude Code en el proyecto y comprueba con /skills que aparecen todas."
