// Copies the app's own files into www/ for the Android build.
// GitHub Pages keeps serving the same files from the repo root, untouched.
// sw.js is left out on purpose: inside the Android app the files ship with
// the app, and an offline worker would keep old files after an app update.
import { rmSync, mkdirSync, copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

// version.json tells installed Android apps which version to download.
// It must match APP_VERSION in index.html, or apps would loop on a wrong update.
const appVersion = (readFileSync('index.html', 'utf8').match(/const APP_VERSION = '(\d+)'/) || [])[1];
const info = JSON.parse(readFileSync('version.json', 'utf8'));
if (!appVersion || info.version !== appVersion || !info.url.endsWith('/web-v' + appVersion + '/www.zip')) {
  console.error('version.json (' + info.version + ') does not match APP_VERSION (' + appVersion + ')');
  process.exit(1);
}

const FILES = [
  'index.html', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'apple-touch-icon.png', 'favicon-48.png'
];
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of FILES) {
  if (!existsSync(f)) { console.error('Missing ' + f); process.exit(1); }
  copyFileSync(f, 'www/' + f);
}
// Capacitor's runtime, so the app can use the Android add-ons (back button,
// fingerprint, print, saving files). Loaded first, only in the Android copy.
copyFileSync('node_modules/@capacitor/core/dist/capacitor.js', 'www/capacitor.js');
const html = readFileSync('www/index.html', 'utf8');
const tag = '<script src="capacitor.js"></script>';
if (!html.includes(tag)) {
  const out = html.replace(/<head>/i, '<head>\n' + tag);
  if (out === html) { console.error('No <head> in index.html'); process.exit(1); }
  writeFileSync('www/index.html', out);
}
console.log('www/ ready: ' + (FILES.length + 1) + ' files, app v' + appVersion);
