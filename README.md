# TASKORA — Personal Productivity Workspace

An original, local-first task manager built for **SyntecxHub Project 1** by Shubham Molke.

TASKORA turns the basic to-do list requirements into a responsive command center: an overview, task editor, Kanban workflow, calendar, focus studio and analytics. Guest mode uses browser storage. Optional Google sign-in connects to Firebase Authentication and Cloud Firestore.

## Run locally

1. Extract the ZIP.
2. Open `index.html` in a browser, or run a local server:
   ```bash
   python -m http.server 8000
   ```
3. Visit http://localhost:8000.

The included sample tasks are demonstration data. Open **Settings → Remove sample tasks** to begin fresh.

## Features

- Create, edit, complete, delete and undo deletion.
- Task priority, dates, notes and individual subtasks.
- Custom collections and category colors.
- Task search, status/priority filtering and sorting.
- Drag-and-drop Kanban board, plus a status selector for touch devices.
- Monthly calendar with selectable dates.
- Pomodoro-style 25-minute focus, 5-minute break, and 15-minute break timers.
- Focus sessions recorded when a focus countdown finishes.
- Dashboard with real task totals and seven-day completion activity.
- Keyboard controls: Ctrl/Cmd+K to search, N to add a task, Escape to close.
- Responsive sidebar and dark/light appearance.
- Browser localStorage persistence and JSON backup import/export.

## Firebase Hosting

Enable Google in Authentication ? Sign-in method and authorize your hosting domain. Use the matching Firebase web configuration in firebase-config.json. For a different project, update .firebaserc as well. Never add service account credentials to the public files.

Run **node tests/smoke.mjs** and **node tests/cloud.mjs**. Run **firebase deploy --only firestore:rules,hosting** from the project root. The build script copies the five public files to dist.

## Project structure

- `index.html` — semantic page shell, navigation, dialog
- `styles.css` — responsive styling, themes, animations
- `app.js` — state, persistence, rendering and interactions
- `tests/smoke.mjs` — lightweight logic and storage tests

## Data model

Task fields: title, notes, category, priority, deadline, status, subtasks, createdAt and completedAt.

Settings ? Sign in with Google opens a private workspace. On first sign-in choose to copy this browser's workspace or start empty. Guest workspaces are specific to the origin. To migrate from localhost, export there and import into an empty cloud workspace on the hosted site. Import replaces the active workspace.

Each account uses one Firestore document at workspaces/{uid}. The app limits the JSON payload to 950,000 bytes. Wait for Synced before closing the tab. Cloud edits are held in memory while offline. If two devices edit concurrently, export your draft before loading the cloud version. Sign out to return to local data. The cloud test uses a simulated Firestore client.

The timer calculates the remaining time using its end timestamp, so the countdown can recover after a page reload. A session whose deadline passes while the page is closed is recorded when the application is reopened. The app does not send background system notifications.

## Tests

With Node.js installed:

```bash
node --check app.js
node tests/smoke.mjs
```

These are logic tests using a lightweight DOM stub, not full browser UI automation.

## Internship requirement coverage

| Requirement | Implementation |
| --- | --- |
| HTML/CSS/JavaScript | Pure vanilla web stack |
| Add/delete/complete | Task editor, check buttons, delete with Undo |
| localStorage | Versioned local workspace + backup |
| Icons or emojis | Custom UI symbols and clear icon button labels |
| Responsive layout | Desktop sidebar, mobile navigation, adaptive cards and grids |

## Illustrated dashboard

Run `npm ci` and `npm run build` before previewing a fresh checkout. Rebuild after changes to `valley.js`. Firebase Hosting runs the build automatically during deployment. The generated bundle includes Three.js and its license.

The balloon tracks the percentage of completed tasks. The island responds to pointer movement. Animation stops offscreen and respects reduced-motion preferences. Without WebGL the static mountain artwork stays visible.
Open Task stars on the overview banner to explore your 12 most recently completed tasks. Select a star for its title and completion date. Press Escape to close. Rebuild after editing sky.js.

## Placement prep

Open Placement prep from the sidebar or Prep on mobile. The daily goal starts at six hours. Completed focus timers count on their scheduled end date. Use the manual log for other study time. The consistency heatmap includes target check-ins, study time, completed non-demo tasks, problems, topics and revisions.

Mark a DSA problem solved, complete a syllabus topic or add a learned topic in Revision. The queue uses gaps of 1, 2, 4 and 7 calendar days after learning or the last review. Reminders appear in the app. Weekly reports compare rolling seven-day periods using local dates and the current daily goal. Editing or deleting entries updates historical totals. Prep data shares workspace sync and JSON backups.
Auto Pomodoro starts a 5-minute break after each focus session and a 15-minute break after every fourth session. The next focus uses your saved duration and task. End cycle resets the session counter. If the app sleeps through an entire following phase, it waits for a new start instead of crediting unattended sessions.
