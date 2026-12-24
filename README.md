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
