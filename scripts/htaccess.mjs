// After the build: turns public/_redirects and public/_headers into .htaccess, for Apache and LiteSpeed (cPanel, hPanel).
import { readFile, writeFile } from 'node:fs/promises';
const rules = (await readFile('public/_redirects', 'utf8')).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
const seen = new Set(); const lines = [];
for (const [from, to] of rules) {
  const wild = from.endsWith('/*'); const base = from.replace(/\/\*$|\/$/, '').slice(1).replace(/[.+()]/g, '\\$&');
  const rule = `RewriteRule ^${base}${wild ? '(/.*)?' : '/?'}$ ${to} [R=301,L]`; if (!seen.has(rule)) { seen.add(rule); lines.push(rule); }
}
await writeFile('dist/.htaccess', `# Made by scripts/htaccess.mjs. Change public/_redirects instead.
Options -Indexes
DirectoryIndex index.html
ErrorDocument 404 /404.html
AddType image/webp .webp
AddType font/woff2 .woff2
AddType application/manifest+json .webmanifest
AddDefaultCharset utf-8
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteCond %{HTTP:X-Forwarded-Proto} !https
RewriteCond %{HTTPS} !=on
RewriteCond %{HTTP_HOST} ^(www\\.)?aspaxhouseplans\\.com$ [NC]
RewriteRule ^ https://www.aspaxhouseplans.com%{REQUEST_URI} [R=301,L]
RewriteCond %{HTTP_HOST} ^aspaxhouseplans\\.com$ [NC]
RewriteRule ^ https://www.aspaxhouseplans.com%{REQUEST_URI} [R=301,L]
${lines.join('\n')}
</IfModule>
<IfModule mod_headers.c>
Header set X-Content-Type-Options "nosniff"
Header set Referrer-Policy "strict-origin-when-cross-origin"
Header set X-Frame-Options "DENY"
<FilesMatch "\\.(webp|png)$">
Header set Cache-Control "public, max-age=2592000"
</FilesMatch>
<FilesMatch "\\.(js|css|woff2)$">
Header set Cache-Control "public, max-age=31536000, immutable"
</FilesMatch>
</IfModule>
<IfModule mod_deflate.c>
AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json application/xml text/plain image/svg+xml
</IfModule>
`);
console.log(`.htaccess written with ${lines.length} redirects.`);
