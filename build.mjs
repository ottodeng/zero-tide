// Assemble the game, shaders, runtime and sky panorama into a single file:// page.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const read = (f) => readFileSync(f, 'utf8');
const result = await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['src/game.js'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  platform: 'browser',
  target: ['safari16', 'chrome112'],
  legalComments: 'none',
  charset: 'utf8',
  loader: { '.webp': 'dataurl' },
});
const js = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = read('src/index.html')
  .replace('/*style*/', () => read('src/style.css'))
  .replace(
    '<!--bundle-->',
    () => `<script>/*\n${read('LICENSE')}\n${read('licenses/three.txt')}*/\n${js}</script>`,
  );
const out = 'index.html';
writeFileSync(out, html);
console.log(out, (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB');
