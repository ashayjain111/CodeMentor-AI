import { mkdir, copyFile } from 'node:fs/promises';
await mkdir('public', { recursive: true });
await copyFile('extension/popup.html', 'public/index.html');
await Promise.all(['popup.js', 'popup.css'].map(file => copyFile('extension/' + file, 'public/' + file)));
