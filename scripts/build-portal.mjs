import { build } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

async function buildPortal() {
  const start = Date.now();
  fs.rmSync(distDir, { recursive: true, force: true });

  // 1. Build CSS (Tailwind v3 compiled + custom styles, minified)
  await build({
    root: rootDir,
    logLevel: 'warn',
    configFile: false,
    css: { postcss: rootDir },
    build: {
      outDir: path.join(distDir, 'css'),
      emptyOutDir: true,
      cssMinify: true,
      rollupOptions: {
        input: path.join(rootDir, 'src/styles/app.css'),
        output: {
          assetFileNames: 'app.css'
        }
      }
    }
  });

  // 2. Build Bootloader (IIFE, minified)
  await build({
    root: rootDir,
    logLevel: 'warn',
    configFile: false,
    build: {
      outDir: path.join(distDir, 'boot'),
      emptyOutDir: true,
      minify: 'esbuild',
      lib: {
        entry: path.join(rootDir, 'src/js/bootloader.js'),
        name: 'GiatUiBootloader',
        formats: ['iife'],
        fileName: () => 'bootloader.js'
      }
    }
  });

  // 3. Build Main Modular App Bundle (IIFE, minified — compatible with document.write, file://, iOS PWA & OTA)
  await build({
    root: rootDir,
    logLevel: 'warn',
    configFile: false,
    build: {
      outDir: path.join(distDir, 'app'),
      emptyOutDir: true,
      minify: 'esbuild',
      target: 'es2020',
      lib: {
        entry: path.join(rootDir, 'src/js/main.js'),
        name: 'GiatUiApp',
        formats: ['iife'],
        fileName: () => 'main.js'
      }
    }
  });

  const templateHtml = fs.readFileSync(path.join(rootDir, 'src/portal.html'), 'utf8');
  const compiledCss = fs.readFileSync(path.join(distDir, 'css/app.css'), 'utf8');
  const compiledBoot = fs.readFileSync(path.join(distDir, 'boot/bootloader.js'), 'utf8')
    .replace(/<\/script>/gi, '<\\/script>');
  const compiledMain = fs.readFileSync(path.join(distDir, 'app/main.js'), 'utf8')
    .replace(/<\/script>/gi, '<\\/script>');

  const outputHtml = templateHtml
    .replace('<!-- @BOOTLOADER -->', () => `<script>${compiledBoot}</script>`)
    .replace('<!-- @STYLES -->', () => `<style>${compiledCss}</style>`)
    .replace('<!-- @MAIN_SCRIPT -->', () => `<script>${compiledMain}</script>`);

  const outPath = path.join(rootDir, 'portal.html');
  fs.writeFileSync(outPath, outputHtml, 'utf8');

  const cssKb = (Buffer.byteLength(compiledCss, 'utf8') / 1024).toFixed(1);
  const jsKb = (Buffer.byteLength(compiledMain, 'utf8') / 1024).toFixed(1);
  const totalKb = (Buffer.byteLength(outputHtml, 'utf8') / 1024).toFixed(1);
  console.log(`Built portal.html in ${Date.now() - start}ms -> Total: ${totalKb} KB (CSS: ${cssKb} KB, JS: ${jsKb} KB)`);
}

buildPortal().catch((err) => {
  console.error('Build failed:', err);
  process.exit(1);
});
