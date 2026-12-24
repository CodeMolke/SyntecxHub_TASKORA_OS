const fs = require('node:fs');
const path = require('node:path');

const output = path.join(__dirname, 'dist');
require('./bundle.cjs');
const files = ['index.html', 'styles.css', 'prep.js', 'app.js', 'cloud.js', 'firebase-config.json', 'valley.min.js', 'taskora-48.png', 'taskora-180.png', 'taskora-512.png'];
fs.mkdirSync(output, { recursive: true });
for (const entry of fs.readdirSync(output, { withFileTypes: true })) {
  if (!entry.isFile() || !files.includes(entry.name)) {
    throw new Error('Unexpected file in dist: ' + entry.name);
  }
}
for (const file of files) {
  fs.copyFileSync(path.join(__dirname, file), path.join(output, file));
}
