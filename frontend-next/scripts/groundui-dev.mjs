import {existsSync, readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const grounduiRoot = path.resolve(appRoot, '../vendor/groundui/packages');

// Exact public entry points prevent package exports from falling back to dist.
export function grounduiSourceAliases() {
  const aliases = {
    '@groundui/react': path.join(grounduiRoot, 'react/src/index.ts'),
    '@groundui/styles': path.join(grounduiRoot, 'styles/src/index.ts'),
  };

  for (const [pkg, prefix] of [['react', '@groundui/react'], ['styles', '@groundui/styles/components']]) {
    const components = path.join(grounduiRoot, pkg, 'src/components');
    for (const entry of readdirSync(components, {withFileTypes: true})) {
      const index = path.join(components, entry.name, 'index.ts');
      if (entry.isDirectory() && existsSync(index)) aliases[`${prefix}/${entry.name}`] = index;
    }
  }

  return aliases;
}

export function grounduiRuntimeAliases() {
  const modules = path.join(appRoot, 'node_modules');
  const names = new Set([
    'react-aria', 'react-aria-components',
    'motion', 'framer-motion', 'motion-dom', 'motion-utils',
    'tailwind-variants', 'tailwind-merge', 'clsx', 'input-otp',
  ]);
  for (const scope of ['@react-aria', '@react-stately', '@react-types', '@internationalized', '@radix-ui']) {
    const directory = path.join(modules, scope);
    if (!existsSync(directory)) continue;
    for (const entry of readdirSync(directory, {withFileTypes: true})) {
      if (entry.isDirectory()) names.add(`${scope}/${entry.name}`);
    }
  }
  const importTarget = (value) => {
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.map(importTarget).find(Boolean);
    if (value && typeof value === 'object') return importTarget(value.import ?? value.default);
    return undefined;
  };
  const aliases = {};
  for (const name of names) {
    const directory = path.join(modules, name);
    const manifest = JSON.parse(readFileSync(path.join(directory, 'package.json'), 'utf8'));
    if (manifest.exports) {
      const exports = Object.keys(manifest.exports).some((key) => key.startsWith('.'))
        ? manifest.exports : {'.': manifest.exports};
      for (const [subpath, value] of Object.entries(exports)) {
        const target = importTarget(value);
        if (target) aliases[subpath === '.' ? name : `${name}/${subpath.slice(2)}`] = path.join(directory, target);
      }
    } else if (manifest.module || manifest.main) {
      aliases[name] = path.join(directory, manifest.module ?? manifest.main);
    }
  }
  return aliases;
}

export function checkGroundUISources() {
  const required = [
    ...Object.values(grounduiSourceAliases()),
    path.join(grounduiRoot, 'styles/index.css'),
    path.join(appRoot, 'scripts/postcss-groundui-source.cjs'),
  ];
  for (const file of required) {
    if (!existsSync(file)) throw new Error(`Missing GroundUI development source: ${file}`);
  }
}
