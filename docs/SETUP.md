# Setting up a development machine

Everything needed to keep developing CrossList on another computer. It is done once per machine.

## 1. Software

| Program           | Version       | What for                                           |
| ----------------- | ------------- | -------------------------------------------------- |
| Node.js           | 24 (`.nvmrc`) | The app, the tests and the Firebase CLI            |
| Git               | any           | Version control (on Windows it includes Git Bash)  |
| Java (JDK)        | 25 or newer   | Firebase emulators (required by firebase-tools 16) |
| GitHub CLI (`gh`) | any           | Signing in to GitHub and pushing                   |

On Windows they install quickly with `winget`:

```powershell
winget install OpenJS.NodeJS.LTS Git.Git Microsoft.OpenJDK.25 GitHub.cli
```

## 2. Code and dependencies

```sh
git clone https://github.com/JoseDaniel369-dev/crosslist.git
cd crosslist
npm ci
npx playwright install chromium webkit   # browsers for the E2E tests
```

## 3. Git identity and GitHub

The repository's git config is **not cloned**, so set it again:

```sh
git config user.name "<your name>"
git config user.email "<your email>"
gh auth login        # HTTPS, with the browser
gh auth setup-git
```

## 4. Check that everything works

```sh
npm run typecheck && npm run lint && npm run test
npm run test:rules   # security rules against the emulator (needs Java)
npm run e2e          # iPhone 13 (WebKit) and Pixel 7 (Chromium); some flows are skipped in WebKit on Windows
npm run build
npm run dev:emu      # app + emulators at http://localhost:5173
```

Target mode with the sample list is at <http://localhost:5173/probar>. To see it on a phone, open the network address Vite prints (with the phone on the same Wi-Fi).

## 5. Publish to the real Firebase project (optional)

Only needed to deploy; the emulators are enough for development.

```sh
npx firebase login                                     # opens the browser (project account)
cp .env.example .env.local                             # then fill in the web app config (Firebase console → Project settings)
npx firebase deploy --only firestore --project prod    # rules and indexes
npm run deploy                                         # build + Hosting at https://croist-930bd.web.app
```

`.env.local` is not cloned (it is in `.gitignore`), so it has to be created again on every machine. The `prod` alias is already in `.firebaserc`.

## 6. Carry on

Read [`STATUS.md`](STATUS.md): it has the exact point where the work stopped, what is left and the decisions taken.
