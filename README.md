# LabSync — University Laboratory Management System

COAL (Computer Organization and Assembly Language) semester project.

LabSync is a React + TypeScript web app for scheduling laboratories, making class reservations,
marking attendance, tracking equipment, weekly reports and user administration.
It runs entirely in the browser with **built-in mock data** (kept in the browser's `localStorage`).
**There is no real database and no backend.**

The project also contains a standalone **8086 Assembly** module (`assembly/`) that implements the
reservation time-conflict check used by the app.

---

## 1. Run on localhost (no Docker)

**Prerequisite:** [Node.js](https://nodejs.org) 20 or newer (22 recommended).

```bash
npm install
npm run dev
```

Open **http://localhost:3000**

Login page: choose a role (Admin / Teacher / Lab Attendant / Student) and press the sign-in button.
Any password of 4+ characters works in this demo (the default `labsync-demo` is pre-filled).

Other commands:

| Command | What it does |
|---|---|
| `npm run build` | Creates the production build in `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | TypeScript type-check (`tsc --noEmit`) |

> No Gemini API key is needed. The old instruction about `GEMINI_API_KEY` came from the AI Studio
> template; nothing in `src/` uses it.

---

## 2. Run with Docker

**Prerequisite:** install [Docker Desktop](https://www.docker.com/products/docker-desktop/)
(Windows/macOS) or Docker Engine (Linux), then **start it** and wait until it says it is running.
Check with `docker --version`.

The image builds the React app and serves it with Nginx.

### Option A – plain Docker commands
```bash
# 1. Build the image (run inside the project folder)
docker build -t labsync .

# 2. Start the container (host port 3000 -> container port 80)
docker run -d --name labsync -p 3000:80 labsync

# 3. Open in the browser
#    http://localhost:3000

# 4. Stop and remove the container
docker stop labsync
docker rm labsync
```

### Option B – Docker Compose (one command)
```bash
docker compose up --build -d      # build + start, then open http://localhost:3000
docker compose down               # stop and remove
```

If port 3000 is already in use (for example `npm run dev` is running), either stop that or change
`-p 3000:80` to `-p 8080:80` and open http://localhost:8080.

---

## 3. 8086 Assembly module (COAL component)

See **[`assembly/README.md`](assembly/README.md)** for the full documentation.

```
assembly/
  reservation_check.asm    8086 source (MASM / EMU8086 syntax)
  RESCHECK.EXE             pre-built DOS executable (run in DOSBox)
  test_cases.txt           test cases + expected results
  README.md                documentation, instruction list, how to run, what was tested
  verify_ts_parity.ts      runs the same cases through the real TypeScript function
```

It re-implements `timesOverlap()` / the duplicate-booking check from
`src/services/labSyncService.ts`: two ranges conflict only if
`startA < endB AND startB < endA` (so a booking starting exactly when another ends is allowed).

**Important:** the Assembly program runs in EMU8086 or DOSBox, **not** in the browser, and it is
**not wired into the React app**. It is a separate, runnable Assembly version of the same logic.

Quick demo in DOSBox: `mount c <path-to>/assembly`, `c:`, `RESCHECK.EXE`, then press `3`.

---

## 4. Project layout

```
src/
  App.tsx, main.tsx, index.css
  components/   Layout, StatusText
  context/      LabSyncContext.tsx   (state + localStorage persistence)
  data/         mockData.ts          (labs, users, timetable, reservations, ...)
  pages/        Login, Dashboard, Timetable, Reservations, Attendance, Equipment, Reports, Users
  services/     labSyncService.ts    (validation + report calculations)
  types/        models.ts
  utils/        exportCsv.ts
assembly/       8086 Assembly module
Dockerfile, docker-compose.yml, .dockerignore
```

Notes
* The page fonts load from Google Fonts. Without internet the app still works and falls back to
  system fonts.
* **Reset demo data:** click **Reset Demo** at the bottom of the sidebar (or clear the site's `localStorage`).
