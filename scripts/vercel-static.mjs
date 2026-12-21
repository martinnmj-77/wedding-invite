// Keep the Cloudflare build unchanged. Only guest assets belong in Vercel's output.
import { cpSync, readFileSync, writeFileSync } from 'node:fs';

const original = 'https://aarohi-kabir-gulbagh-2027.huedlife-6309.chatgpt.site/';
const domain = process.env.INVITE_DOMAIN || (process.env.VERCEL_ENV === 'production'
  ? process.env.VERCEL_PROJECT_PRODUCTION_URL : null) || process.env.VERCEL_URL;
if (!domain || !/^[a-z0-9.-]+$/i.test(domain)) {
  throw new Error('Set INVITE_DOMAIN to the public hostname without https:// or a path.');
}
const url = new URL('https://' + domain).href;
const html = readFileSync('invite.html', 'utf8')
  .replaceAll(original, url)
  .replaceAll(encodeURIComponent(original), encodeURIComponent(url));

cpSync('public', 'dist', {recursive: true});
writeFileSync('dist/index.html', html);
