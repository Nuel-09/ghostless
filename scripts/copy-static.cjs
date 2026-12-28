const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..', 'src', 'renderer', 'index.html');
const destDir = path.join(__dirname, '..', 'dist', 'renderer');
const dest = path.join(destDir, 'index.html');

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);

// Copy marked.min.js from node_modules into dist/renderer
const markedSrc = path.join(__dirname, '..', 'node_modules', 'marked', 'lib', 'marked.umd.js');
const markedDest = path.join(destDir, 'marked.min.js');
fs.copyFileSync(markedSrc, markedDest);
