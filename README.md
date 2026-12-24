# TASKORA — Personal Productivity Workspace

An original, frontend-only task manager built for **SyntecxHub Project 1** by Shubham Molke.

TASKORA turns the basic to-do list requirements into a responsive command center: an overview, task editor, Kanban workflow, calendar, focus studio and analytics. There are no API keys, frameworks, network requests or package installation required.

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

## Deploy to Vercel

Push the extracted files to a new GitHub repository (suggested name: `SyntecxHub_TASKORA`). Import it in Vercel, choose **Other** as the framework preset, leave build command blank, and serve the project root containing `index.html`. No build step, environment variables, or backend are needed.

## Project structure

- `index.html` — semantic page shell, navigation, dialog
- `styles.css` — responsive styling, themes, animations
- `app.js` — state, persistence, rendering and interactions
- `tests/smoke.mjs` — lightweight logic and storage tests

## Data model

Task fields: title, notes, category, priority, deadline, status, subtasks, createdAt and completedAt.

All data stays in the current browser storage. Different browsers, devices and origins have independent workspaces. Export a backup before deleting browser storage or moving devices. There is no login, cloud sync, or server-side database.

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
