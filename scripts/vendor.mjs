// Copies / bundles the third-party libraries into ./vendor so the game needs no CDN (offline-capable).
// Run once after `npm install`:  npm run vendor      (the vendored files are committed / shipped)
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, statSync } from 'node:fs';

mkdirSync('vendor', { recursive: true });

// Three.js 0.160 ships a standalone ES module build.
copyFileSync('node_modules/three/build/three.module.min.js', 'vendor/three.module.min.js');

// jszip and pdf.js are CommonJS/UMD: bundle each into one ES module with a default export
// (what the CDN "+esm" builds used to provide).
const common = { bundle: true, format: 'esm', platform: 'browser', minify: true, logLevel: 'error', legalComments: 'none' };
await build({ ...common, entryPoints: ['node_modules/jszip/dist/jszip.min.js'], outfile: 'vendor/jszip.js' });
await build({ ...common, entryPoints: ['node_modules/pdfjs-dist/legacy/build/pdf.js'], outfile: 'vendor/pdf.js' });
await build({ ...common, entryPoints: ['node_modules/pdfjs-dist/legacy/build/pdf.worker.js'], outfile: 'vendor/pdf.worker.js' });

for (const f of ['three.module.min.js', 'jszip.js', 'pdf.js', 'pdf.worker.js']) {
    console.log(f.padEnd(24), (statSync('vendor/' + f).size / 1024).toFixed(0).padStart(6), 'KB');
}
