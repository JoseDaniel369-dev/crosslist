# Puesta en marcha en un ordenador nuevo

Todo lo necesario para seguir desarrollando CrossList desde otro equipo. Se hace una sola vez por ordenador.

## 1. Programas

| Programa          | Versión         | Para qué                                             |
| ----------------- | --------------- | ---------------------------------------------------- |
| Node.js           | 24 (`.nvmrc`)   | La app, los tests y el CLI de Firebase               |
| Git               | cualquiera      | Control de versiones (en Windows trae Git Bash)      |
| Java (JDK)        | 25 o superior   | Emuladores de Firebase (los exige firebase-tools 16) |
| GitHub CLI (`gh`) | cualquiera      | Iniciar sesión en GitHub y hacer push                |
| Python 3          | 3.10 o superior | La skill `ui-ux-pro-max` (en Windows: `py -3 …`)     |
| Claude Code       | la última       | El asistente, con las skills del proyecto            |

En Windows se instalan rápido con `winget`:

```powershell
winget install OpenJS.NodeJS.LTS Git.Git Microsoft.OpenJDK.25 GitHub.cli Python.Python.3.13
```

## 2. Código y dependencias

```bash
git clone https://github.com/JoseDaniel369-dev/crosslist.git
cd crosslist
npm ci
npx playwright install chromium webkit   # navegadores para los tests E2E
```

## 3. Identidad de git y GitHub

La configuración de git del repo **no se clona**: hay que volver a ponerla.

```bash
git config user.name "JosedanielDAW"
git config user.email "josedanielgarcialeon4@gmail.com"
gh auth login        # cuenta JoseDaniel369-dev, por HTTPS y con el navegador
gh auth setup-git
```

Recuerda: ningún commit lleva `Co-Authored-By: Claude` ni otra atribución a la IA (está en `CLAUDE.md`).

## 4. Skills de Claude Code

Las skills son globales del usuario, así que no vienen en el repositorio. Para instalar todas las de la tabla de `CLAUDE.md`, ejecuta desde Git Bash:

```bash
bash scripts/instalar-skills.sh
```

- El script **no** instala `firebase-basics`: se quitó a propósito porque pide auto-actualizarse y Snyk la marcó como crítica.
- `npx impeccable install` instala también el **hook de diseño** de impeccable. Revisa cada aviso; si el hook no queda activo, actívalo desde Claude Code con `/impeccable hooks on`.

## 5. Comprobar que todo funciona

```bash
npm run typecheck && npm run lint && npm run test   # 228 tests unitarios
npm run test:rules                                  # 48 tests de reglas (emulador, Java)
npm run e2e                                         # 66 tests en iPhone y Android (10 se omiten en WebKit)
npm run build
npm run dev:emu                                     # app + emuladores en http://localhost:5173
```

El Modo Objetivo con la lista de ejemplo está en <http://localhost:5173/comprar>. Para verlo en el móvil, abre la dirección de red que muestra Vite (con el móvil en la misma wifi).

## 6. Publicar en el proyecto real de Firebase (opcional)

Solo hace falta para desplegar; para desarrollar bastan los emuladores.

```bash
npx firebase login                       # abre el navegador (cuenta del proyecto)
cp .env.example .env.local               # y rellena la configuración web de la app (consola de Firebase → Configuración del proyecto)
npx firebase deploy --only firestore --project prod   # reglas e índices
npm run deploy                           # build + Hosting en https://croist-930bd.web.app
```

`.env.local` no se clona (está en `.gitignore`): hay que recrearlo en cada ordenador. El alias `prod` ya está en `.firebaserc`.

## 7. Seguir con el desarrollo

Abre Claude Code en la carpeta del proyecto y pídele que lea **`docs/ESTADO.md`**: ahí están el punto exacto en el que se quedó el trabajo, los siguientes pasos y las decisiones tomadas.
