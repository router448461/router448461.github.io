import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'crt.css'), 'utf8');
const headers = fs.readFileSync(path.join(root, '_headers'), 'utf8');
const errorPage = fs.readFileSync(path.join(root, '404.html'), 'utf8');
const errors = [];

for (const [label, pattern] of [
  ['TARTARIA page title', /<title>TARTARIA<\/title>/],
  ['centred TARTARIA heading', /<h1 class="flicker">TARTARIA<\/h1>/],
  ['external CRT stylesheet', /href="\/crt\.css"/],
  ['Open Graph image metadata', /property="og:image"/],
  ['web manifest link', /href="\/site\.webmanifest"/]
]) {
  if (!pattern.test(index)) errors.push(`Missing ${label}`);
}

if (!fs.existsSync(path.join(root, 'og-image.svg'))) errors.push('Open Graph image missing');
if (!fs.existsSync(path.join(root, 'site.webmanifest'))) errors.push('Web manifest missing');
if (/<style\b/i.test(index)) errors.push('Inline style block detected in index.html');
if (/<script\b/i.test(index)) errors.push('Unexpected inline script in index.html');
if (/BINANCE|COINBASE|STARLINK|Referral Guides|qr\//i.test(index)) errors.push('Old referral content remains in index.html');
if (!css.includes('ui-monospace')) errors.push('CRT typography is not fixed-width');
if (!css.includes('--phosphor:#9bbc72')) errors.push('Classic green phosphor colour missing');
if (!css.includes('prefers-reduced-motion')) errors.push('Reduced-motion support missing');

for (const token of ['unsafe-inline', 'unsafe-eval']) {
  if (headers.includes(token)) errors.push(`Forbidden CSP token detected: ${token}`);
}
const requiredHeaders = [
  "default-src 'none'", 'Content-Security-Policy:', "style-src 'self'",
  "style-src-elem 'self'", "style-src-attr 'none'", "script-src 'self'",
  "script-src-elem 'self'", "script-src-attr 'none'", "object-src 'none'",
  "base-uri 'none'", "frame-src 'none'", "frame-ancestors 'none'",
  "child-src 'none'", "form-action 'none'", "worker-src 'none'",
  "manifest-src 'self'", 'Strict-Transport-Security:',
  'X-Content-Type-Options: nosniff', 'X-Frame-Options: DENY',
  'Referrer-Policy: strict-origin-when-cross-origin',
  'Cross-Origin-Opener-Policy: same-origin', 'Cross-Origin-Resource-Policy: same-origin'
];
for (const token of requiredHeaders) {
  if (!headers.includes(token)) errors.push(`Required security header/token missing: ${token}`);
}
if (/<style\b/i.test(errorPage)) errors.push('Inline style block detected in 404.html');
if (!/href="\/404\.css(?:\?[^"]*)?"/.test(errorPage)) errors.push('External 404 stylesheet link missing');
if (!fs.existsSync(path.join(root, '404.css'))) errors.push('404.css missing');
if (!fs.existsSync(path.join(root, '404.html'))) errors.push('404.html missing');

if (errors.length) {
  console.error('TARTARIA site validation FAILED');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log('TARTARIA CRT page and security headers validated.');
