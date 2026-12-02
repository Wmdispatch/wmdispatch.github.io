// Run after "npx cap add android": declares what the app uses on the phone.
// Camera: the in-app camera (getUserMedia). No location, no microphone.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const p = 'android/app/src/main/AndroidManifest.xml';
let x = readFileSync(p, 'utf8');
const perms = [
  '<uses-permission android:name="android.permission.INTERNET" />',
  '<uses-permission android:name="android.permission.CAMERA" />',
  '<uses-feature android:name="android.hardware.camera" android:required="false" />',
  // v67 (C-3): Android 10 and older need these to save into Documents and Pictures.
  '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="29" />',
  '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />'
];
for (const line of perms) {
  const name = line.match(/android:name="([^"]+)"/)[1];
  if (!x.includes('"' + name + '"')) x = x.replace('</manifest>', '    ' + line + '\n</manifest>');
}
if (!x.includes('android:requestLegacyExternalStorage')) x = x.replace('<application', '<application\n        android:requestLegacyExternalStorage="true"');   // v67 (C-3): Android 10
if (!x.includes('android:usesCleartextTraffic')) x = x.replace('<application', '<application\n        android:usesCleartextTraffic="false"');
// v58 (C-7): reports, photos and the app-lock keys must not leave the phone through
// Android cloud backup or phone-to-phone transfer.
x = x.replace(/android:allowBackup="true"/, 'android:allowBackup="false"');
if (!x.includes('android:allowBackup')) x = x.replace('<application', '<application\n        android:allowBackup="false"');
// Android 12+: allowBackup does not stop phone-to-phone transfer, so exclude everything there too.
if (!x.includes('android:dataExtractionRules')) x = x.replace('<application', '<application\n        android:dataExtractionRules="@xml/data_extraction_rules"');
mkdirSync('android/app/src/main/res/xml', { recursive: true });
const ex = ['root', 'file', 'database', 'sharedpref', 'external'].map(d => `    <exclude domain="${d}" path="." />`).join('\n');
writeFileSync('android/app/src/main/res/xml/data_extraction_rules.xml',
  `<?xml version="1.0" encoding="utf-8"?>\n<data-extraction-rules>\n  <cloud-backup>\n${ex}\n  </cloud-backup>\n  <device-transfer>\n${ex}\n  </device-transfer>\n</data-extraction-rules>\n`);
writeFileSync(p, x);
console.log('AndroidManifest.xml patched');

// Version number: each cloud build gets a higher number, so Android installs it as an update.
const g = 'android/app/build.gradle';
const run = parseInt(process.env.BUILD_NUMBER || '1', 10);
let b = readFileSync(g, 'utf8');
b = b.replace(/versionCode\s+\d+/, 'versionCode ' + run).replace(/versionName\s+"[^"]*"/, 'versionName "1.0.' + run + '"');
writeFileSync(g, b);
console.log('build.gradle version set to 1.0.' + run + ' (' + run + ')');
