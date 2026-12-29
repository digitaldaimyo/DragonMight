import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const vendor = join(dist, 'vendor');

await rm(dist, { recursive: true, force: true });
await mkdir(join(vendor, 'files'), { recursive: true });
await cp(join(root, 'index.html'), join(dist, 'index.html'));
await cp(join(root, 'js'), join(dist, 'js'), { recursive: true });

// The supplied game uses ordered classic scripts sharing a global scope.
// Copy them unchanged rather than bundling them as separate ES modules.
const three = join(root, 'node_modules', 'three');
await cp(join(three, 'build', 'three.min.js'), join(vendor, 'three.min.js'));
await cp(join(three, 'LICENSE'), join(vendor, 'three-LICENSE.txt'));

const fontCss = [];
for (const [family, weights] of [['grenze', [400, 500, 600, 700]], ['grenze-gotisch', [500, 700]]]) {
  const dir = join(root, 'node_modules', '@fontsource', family);
  for (const weight of weights) {
    for (const subset of ['latin', 'latin-ext']) {
      const css = await readFile(join(dir, `${subset}-${weight}.css`), 'utf8');
      fontCss.push(css);
      for (const [, file] of css.matchAll(/url\(\.\/files\/([^)]*)\)/g)) {
        await cp(join(dir, 'files', file), join(vendor, 'files', file));
      }
    }
  }
  await cp(join(dir, 'LICENSE'), join(vendor, `${family}-LICENSE.txt`));
}
await writeFile(join(vendor, 'fonts.css'), fontCss.join('\n\n'));
console.log(`Built The Fifth Banner: ${(await readdir(join(dist, 'js'))).length} game scripts; local Three.js and fonts.`);
