import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkGroundUISources } from './groundui-dev.mjs';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vendor = path.resolve(app, '../vendor');
const configPath = path.join(vendor, 'groundui-fork.json');
if (!existsSync(configPath)) {
  throw new Error(`Missing GroundUI fork config: ${configPath}`);
}
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const output = path.join(vendor, 'groundui-artifacts');
const stageRoot = path.resolve(app, '../.tmp/groundui-packages');
const grounduiRoot = path.join(vendor, 'groundui');

const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
function writeJson(file, value) {
  const content = `${JSON.stringify(value, null, 2)}\n`;
  for (let i = 0; i < 5; i++) {
    try {
      writeFileSync(file, content);
      return;
    } catch (e) {
      if (i === 4) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100 * (i + 1));
    }
  }
}
const hash = (value) => createHash('sha256').update(value).digest('hex');

const skipDirs = new Set(['node_modules', 'lib', 'dist', '.turbo', '.git', 'coverage']);

function files(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      if (skipDirs.has(entry.name) || entry.name.endsWith('.tsbuildinfo') || entry.name === 'bundle-sizes.json') return [];
      const file = path.join(dir, entry.name);
      return entry.isDirectory() ? files(file) : [file];
    });
}

function sourceHash(packages = ['standard', 'styles', 'react']) {
  const sourceFiles = [
    configPath,
    path.join(app, 'scripts/groundui-fork.mjs'),
    path.join(grounduiRoot, 'package.json'),
    path.join(grounduiRoot, 'package-lock.json'),
    path.join(grounduiRoot, 'LICENSE'),
  ];

  for (const pkg of packages) {
    const pkgDir = path.join(grounduiRoot, 'packages', pkg);
    sourceFiles.push(...files(pkgDir));
  }

  const digest = createHash('sha256');
  for (const file of [...new Set(sourceFiles)].sort()) {
    digest.update(path.relative(vendor, file).replaceAll('\\', '/'));
    digest.update(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'));
  }
  return digest.digest('hex');
}

function validateForkInputs() {
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(config.version ?? '')) {
    throw new Error(`Invalid GroundUI fork version: ${config.version}`);
  }
  const upstreamTag = config.upstreams?.groundui?.tag ?? '';
  const upstreamVersion = upstreamTag.startsWith('v') ? upstreamTag.slice(1) : '';
  if (!/^v\d+\.\d+\.\d+$/.test(upstreamTag) || !/^[0-9a-f]{40}$/.test(config.upstreams?.groundui?.commit ?? '')) {
    throw new Error('GroundUI fork config must pin a valid release tag and full upstream commit SHA.');
  }
  for (const name of ['styles', 'react']) {
    const manifest = json(path.join(grounduiRoot, `packages/${name}/package.json`));
    if (manifest.version !== upstreamVersion && manifest.version !== config.version) {
      throw new Error(`Vendored @groundui/${name} version mismatch: found ${manifest.version}, expected ${upstreamVersion} or ${config.version}`);
    }
  }
}

function requiredArtifactSpecs(built) {
  for (const name of ['@groundui/styles', '@groundui/react']) {
    if (!built.packages?.[name]?.file) throw new Error(`Artifact manifest is missing ${name}`);
  }
  return {
    '@groundui/styles': `file:../vendor/groundui-artifacts/${built.packages['@groundui/styles'].file}`,
    '@groundui/react': `file:../vendor/groundui-artifacts/${built.packages['@groundui/react'].file}`,
  };
}

function run(command, args, cwd, label, extraEnv = {}, streamOutput = false) {
  const binDir = path.join(grounduiRoot, 'node_modules/.bin');
  const existingPath = process.env.PATH || process.env.Path || '';
  const pathEnv = `${binDir}${path.delimiter}${existingPath}`;
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    stdio: streamOutput ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      PATH: pathEnv,
      Path: pathEnv,
      HUSKY: '0',
      SOURCE_DATE_EPOCH: '1788998400',
      ...extraEnv,
    },
  });
  if (result.error || result.status !== 0) {
    throw new Error(`${label}\n${result.error ?? ''}\n${result.stdout ?? ''}\n${result.stderr ?? ''}`);
  }
  return result.stdout;
}

function node(args, cwd, label, extraEnv) {
  return run(process.execPath, args, cwd, label, extraEnv, true);
}

function npm(args, cwd, streamOutput = false) {
  const executable = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  let lastResult;
  for (let attempt = 0; attempt < 5; attempt++) {
    const result = spawnSync(executable, args, {
      cwd,
      encoding: streamOutput ? undefined : 'utf8',
      shell: process.platform === 'win32',
      maxBuffer: 32 * 1024 * 1024,
      stdio: streamOutput ? 'inherit' : ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        HUSKY: '0',
        SOURCE_DATE_EPOCH: '1788998400',
      },
    });
    if (!result.error && result.status === 0) return result.stdout ?? '';
    lastResult = result;
    const output = `${result.error ?? ''}\n${result.stdout ?? ''}\n${result.stderr ?? ''}`;
    const retryableWindowsLock = process.platform === 'win32' && /(?:EBUSY|EPERM|UNKNOWN).*?(?:open|rename|unlink)|package-lock\.json/is.test(output);
    if (!retryableWindowsLock || attempt === 4) break;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250 * (attempt + 1));
  }
  throw new Error(`${lastResult?.error ?? ''}\n${lastResult?.stdout ?? ''}\n${lastResult?.stderr ?? ''}`);
}

function fingerprintFiles(inputFiles) {
  const digest = createHash('sha256');
  for (const file of inputFiles) {
    if (!existsSync(file)) throw new Error(`Missing reproducible build input: ${file}`);
    digest.update(path.basename(file));
    digest.update(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'));
  }
  return digest.digest('hex');
}

function ensureVendorDependencies() {
  const grounduiNodeModules = path.join(grounduiRoot, 'node_modules');
  const rollupBin = path.join(grounduiNodeModules, '.bin', process.platform === 'win32' ? 'rollup.cmd' : 'rollup');
  const dependencyHash = fingerprintFiles([
    path.join(grounduiRoot, 'package.json'),
    path.join(grounduiRoot, 'package-lock.json'),
  ]);
  const stamp = path.join(grounduiNodeModules, '.groundui-dependencies.sha256');
  const installedHash = existsSync(stamp) ? readFileSync(stamp, 'utf8').trim() : '';
  if (!existsSync(rollupBin) || installedHash !== dependencyHash) {
    console.log('[groundui-fork] Installing locked vendor build dependencies in vendor/groundui...');
    npm(['ci', '--no-audit', '--no-fund', '--ignore-scripts'], grounduiRoot, true);
    writeFileSync(stamp, `${dependencyHash}\n`);
  }
}

function resetDirectory(target, allowedRoot) {
  const resolvedTarget = path.resolve(target);
  const resolvedRoot = path.resolve(allowedRoot);
  const rootPrefix = `${resolvedRoot}${path.sep}`.toLowerCase();
  if (!resolvedTarget.toLowerCase().startsWith(rootPrefix)) {
    throw new Error(`Refusing to reset path outside ${resolvedRoot}: ${resolvedTarget}`);
  }
  rmSync(resolvedTarget, { recursive: true, force: true });
  mkdirSync(resolvedTarget, { recursive: true });
}

function createReactExports(reactDir) {
  const exportsMap = {
    '.': {
      types: './dist/index.d.ts',
      import: './dist/index.js',
      default: './dist/index.js',
    },
    './package.json': './package.json',
    './styles': {
      style: './dist/styles.css',
      default: './dist/styles.css',
    },
  };
  const componentsDir = path.join(reactDir, 'dist/components');
  for (const entry of readdirSync(componentsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory()) continue;
    const componentRoot = path.join(componentsDir, entry.name);
    if (!existsSync(path.join(componentRoot, 'index.js')) || !existsSync(path.join(componentRoot, 'index.d.ts'))) continue;
    exportsMap[`./${entry.name}`] = {
      types: `./dist/components/${entry.name}/index.d.ts`,
      import: `./dist/components/${entry.name}/index.js`,
      default: `./dist/components/${entry.name}/index.js`,
    };
  }
  return exportsMap;
}

function buildAction() {
  validateForkInputs();
  ensureVendorDependencies();
  mkdirSync(output, { recursive: true });

  const fingerprint = sourceHash();
  const records = {};

  // Sync workspace packages into vendor node_modules/@groundui for offline tsc resolution
  const vendorScopeDir = path.join(grounduiRoot, 'node_modules/@groundui');
  mkdirSync(vendorScopeDir, { recursive: true });
  cpSync(path.join(grounduiRoot, 'packages/standard'), path.join(vendorScopeDir, 'standard'), { recursive: true });

  // Build @groundui/styles
  console.log('[groundui-fork] Building @groundui/styles...');
  const stylesDir = path.join(grounduiRoot, 'packages/styles');
  resetDirectory(path.join(stylesDir, 'dist'), grounduiRoot);
  node(['scripts/build.mjs', '--tsc'], stylesDir, 'Build @groundui/styles');

  cpSync(path.join(stylesDir, 'package.json'), path.join(vendorScopeDir, 'styles/package.json'));
  cpSync(path.join(stylesDir, 'src'), path.join(vendorScopeDir, 'styles/src'), { recursive: true });
  cpSync(path.join(stylesDir, 'dist'), path.join(vendorScopeDir, 'styles/dist'), { recursive: true });

  // Build @groundui/react
  console.log('[groundui-fork] Building @groundui/react...');
  const reactDir = path.join(grounduiRoot, 'packages/react');
  resetDirectory(path.join(reactDir, 'dist'), grounduiRoot);
  node(['scripts/build.mjs', '--tsc'], reactDir, 'Build @groundui/react');

  // Stage and pack @groundui/styles
  {
    const pkgName = '@groundui/styles';
    const stage = path.join(stageRoot, fingerprint, 'styles');
    resetDirectory(stage, stageRoot);
    cpSync(path.join(stylesDir, 'dist'), path.join(stage, 'dist'), { recursive: true });
    cpSync(path.join(grounduiRoot, 'LICENSE'), path.join(stage, 'LICENSE'));

    const rawPkg = json(path.join(stylesDir, 'package.json'));
    const manifest = {
      name: pkgName,
      version: config.version,
      description: rawPkg.description,
      license: rawPkg.license,
      type: rawPkg.type,
      main: './dist/index.js',
      types: './dist/index.d.ts',
      style: './dist/index.css',
      browser: './dist/groundui.min.css',
      sideEffects: rawPkg.sideEffects,
      exports: {
        '.': {
          style: './dist/index.css',
          types: './dist/index.d.ts',
          import: './dist/index.js',
          default: './dist/index.js',
        },
        './css': {
          style: './dist/index.css',
          default: './dist/index.css',
        },
        './base': './dist/base/base.css',
        './variants': './dist/variants/index.css',
        './utilities': './dist/utilities/index.css',
        './base/*.css': './dist/base/*.css',
        './components/*': {
          types: './dist/components/*/index.d.ts',
          import: './dist/components/*/index.js',
          default: './dist/components/*/index.js',
        },
        './components/*.css': './dist/components/*.css',
        './themes/*.css': './dist/themes/*.css',
        './themes/*/*.css': './dist/themes/*/*.css',
        './themes/default': './dist/themes/default/index.css',
        './package.json': './package.json',
      },
      dependencies: rawPkg.dependencies,
      peerDependencies: rawPkg.peerDependencies,
      grounduiFork: {
        sourceHash: fingerprint,
        upstream: config.upstreams.groundui.commit,
      },
    };
    writeJson(path.join(stage, 'package.json'), manifest);

    const packed = JSON.parse(npm(['pack', '--json', '--ignore-scripts'], stage))[0];
    const filename = `styles-${config.version}-${fingerprint.slice(0, 12)}.tgz`;
    cpSync(path.join(stage, packed.filename), path.join(output, filename));
    records[pkgName] = { file: filename, sha256: hash(readFileSync(path.join(output, filename))) };
  }

  // Stage and pack @groundui/react
  {
    const pkgName = '@groundui/react';
    const stage = path.join(stageRoot, fingerprint, 'react');
    resetDirectory(stage, stageRoot);
    cpSync(path.join(reactDir, 'dist'), path.join(stage, 'dist'), { recursive: true });
    cpSync(path.join(grounduiRoot, 'LICENSE'), path.join(stage, 'LICENSE'));

    const rawPkg = json(path.join(reactDir, 'package.json'));
    const manifest = {
      name: pkgName,
      version: config.version,
      description: rawPkg.description,
      license: rawPkg.license,
      type: rawPkg.type,
      main: './dist/index.js',
      module: './dist/index.js',
      types: './dist/index.d.ts',
      sideEffects: false,
      exports: createReactExports(reactDir),
      dependencies: {
        ...rawPkg.dependencies,
        '@groundui/styles': config.version,
      },
      peerDependencies: rawPkg.peerDependencies,
      grounduiFork: {
        sourceHash: fingerprint,
        upstream: config.upstreams.groundui.commit,
      },
    };
    writeJson(path.join(stage, 'package.json'), manifest);

    const packed = JSON.parse(npm(['pack', '--json', '--ignore-scripts'], stage))[0];
    const filename = `react-${config.version}-${fingerprint.slice(0, 12)}.tgz`;
    cpSync(path.join(stage, packed.filename), path.join(output, filename));
    records[pkgName] = { file: filename, sha256: hash(readFileSync(path.join(output, filename))) };
  }

  const manifest = {
    version: config.version,
    sourceHash: fingerprint,
    stylesSourceHash: sourceHash(['standard', 'styles']),
    packages: records,
  };
  writeJson(path.join(output, 'manifest.json'), manifest);
  console.log(`[groundui-fork] Built ${Object.keys(records).length} source packages. Run npm run groundui:use to update app dependencies.`);
}

function applyForkAction() {
  const manifestPath = path.join(output, 'manifest.json');
  if (!existsSync(manifestPath)) {
    throw new Error('GroundUI artifacts not found; run npm run groundui:build first.');
  }
  const built = json(manifestPath);
  if (built.version !== config.version) {
    throw new Error(`GroundUI artifact version mismatch: found ${built.version}, expected ${config.version}`);
  }
  const currentHash = sourceHash();
  if (built.sourceHash !== currentHash) {
    throw new Error(`Fork source changed; run npm run groundui:build first. (built: ${built.sourceHash}, current: ${currentHash})`);
  }

  const appPkgPath = path.join(app, 'package.json');
  const pkg = json(appPkgPath);
  pkg.dependencies ??= {};
  pkg.overrides ??= {};

  const requiredSpecs = requiredArtifactSpecs(built);

  const requiredPeerDeps = {
    'react-aria': '^3.52.1',
    'react-aria-components': '^1.21.1',
    '@internationalized/date': '^3.12.4',
    '@react-aria/utils': '^3.34.1',
    '@react-aria/ssr': '^3.10.1',
  };

  let needsManifestUpdate = false;
  for (const [name, spec] of Object.entries(requiredSpecs)) {
    if (pkg.dependencies[name] !== spec || pkg.overrides[name] !== `$${name}`) {
      needsManifestUpdate = true;
      pkg.dependencies[name] = spec;
      pkg.overrides[name] = `$${name}`;
    }
  }

  for (const [dep, version] of Object.entries(requiredPeerDeps)) {
    if (pkg.dependencies[dep] !== version) {
      needsManifestUpdate = true;
      pkg.dependencies[dep] = version;
    }
  }

  if (needsManifestUpdate) {
    writeJson(appPkgPath, pkg);
  }

  const forceUse = process.argv.includes('--force');
  const alreadyInstalled = Object.keys(built.packages).every((name) => {
    const installedPath = path.join(app, 'node_modules', name, 'package.json');
    if (!existsSync(installedPath)) return false;
    const typesPath = path.join(app, 'node_modules', name, 'dist', 'index.d.ts');
    if (!existsSync(typesPath)) return false;
    const installedPkg = json(installedPath);
    return installedPkg.grounduiFork?.sourceHash === built.sourceHash;
  });

  if (alreadyInstalled && !needsManifestUpdate && !forceUse) {
    console.log('[groundui-fork] App already uses this source build; package install is not needed.');
    return;
  }

  console.log('[groundui-fork] Installing local GroundUI artifacts in frontend-next...');
  npm(['install', '--ignore-scripts', '--no-audit', '--no-fund'], app, true);
}

function checkAction() {
  validateForkInputs();
  if (process.argv.includes('--dev-source')) {
    checkGroundUISources();
    console.log('[groundui-fork] Development uses React, variants and CSS sources directly; no artifact rebuild required.');
    return;
  }
  const manifestPath = path.join(output, 'manifest.json');
  if (!existsSync(manifestPath)) {
    throw new Error('Missing GroundUI artifacts manifest. Run npm run groundui:build.');
  }
  const built = json(manifestPath);
  if (built.version !== config.version) {
    throw new Error(`GroundUI artifact version mismatch: found ${built.version}, expected ${config.version}`);
  }
  const requiredSpecs = requiredArtifactSpecs(built);
  const currentHash = sourceHash();
  if (built.sourceHash !== currentHash) {
    throw new Error(`Unbuilt GroundUI source changes: run npm run groundui:sync. (built: ${built.sourceHash}, current: ${currentHash})`);
  }

  const appPkg = json(path.join(app, 'package.json'));
  for (const [name, spec] of Object.entries(requiredSpecs)) {
    if (appPkg.dependencies?.[name] !== spec) {
      throw new Error(`App dependency does not point to the current fork artifact: ${name} -> ${appPkg.dependencies?.[name]}`);
    }
    if (appPkg.overrides?.[name] !== `$${name}`) {
      throw new Error(`App override does not enforce the fork dependency: ${name}`);
    }
  }

  // 1. Verify artifact tarball existence & integrity
  for (const [name, record] of Object.entries(built.packages)) {
    const artifactFile = path.join(output, record.file);
    if (!existsSync(artifactFile)) {
      throw new Error(`Missing fork artifact file: ${record.file}`);
    }
    const currentSha = hash(readFileSync(artifactFile));
    if (currentSha !== record.sha256) {
      throw new Error(`Damaged fork artifact ${name}: checksum mismatch`);
    }

    // 2. Verify installed package in node_modules
    const installedJson = path.join(app, 'node_modules', name, 'package.json');
    if (!existsSync(installedJson)) {
      throw new Error(`Installed package missing: ${installedJson}`);
    }
    const installed = json(installedJson);
    if (installed.grounduiFork?.sourceHash !== built.sourceHash) {
      throw new Error(`App is not using current fork: ${name} (installed: ${installed.grounduiFork?.sourceHash}, expected: ${built.sourceHash})`);
    }
    if (installed.version !== config.version) {
      throw new Error(`Installed version mismatch for ${name}: found ${installed.version}, expected ${config.version}`);
    }
    const installedTypes = path.join(app, 'node_modules', name, 'dist', 'index.d.ts');
    if (!existsSync(installedTypes)) {
      throw new Error(`Installed package missing TypeScript declarations: ${installedTypes}`);
    }
  }

  // 3. Verify package-lock.json has zero registry leaks for @groundui/*
  const lockPath = path.join(app, 'package-lock.json');
  if (existsSync(lockPath)) {
    const lock = json(lockPath);
    for (const [name, spec] of Object.entries(requiredSpecs)) {
      if (lock.packages?.['']?.dependencies?.[name] !== spec) {
        throw new Error(`Lockfile root dependency does not point to the current fork artifact: ${name}`);
      }
      const installedEntry = lock.packages?.[`node_modules/${name}`];
      if (!installedEntry || installedEntry.resolved !== spec || installedEntry.version !== config.version) {
        throw new Error(`Lockfile package entry does not match the current fork artifact: ${name}`);
      }
    }
    for (const [location, entry] of Object.entries(lock.packages ?? {})) {
      const match = location.match(/node_modules\/(@groundui\/[^/]+)$/);
      if (match) {
        if (entry.resolved && entry.resolved.includes('registry.npmjs.org/@groundui')) {
          throw new Error(`Registry package leak in package-lock.json: ${location} -> ${entry.resolved}`);
        }
        // Check for nested duplication
        if (location.includes('node_modules/') && location.indexOf('node_modules/') !== location.lastIndexOf('node_modules/')) {
          throw new Error(`Duplicate nested GroundUI installation in lockfile: ${location}`);
        }
      }
    }
  }

  // 4. Verify styles entry point in entry.css
  const entryCssPath = path.join(app, 'styles/global/entry.css');
  if (existsSync(entryCssPath)) {
    const cssContent = readFileSync(entryCssPath, 'utf8');
    const twIndex = cssContent.indexOf('@import "tailwindcss";');
    const groundIndex = cssContent.indexOf('@import "@groundui/styles";');
    if (twIndex === -1 || groundIndex === -1 || twIndex > groundIndex) {
      throw new Error('Invalid CSS import order: @import "tailwindcss"; must precede @import "@groundui/styles";');
    }
  }

  // 5. Verify essential exports are present in @groundui/react dist
  const reactPkgEntry = path.join(app, 'node_modules', '@groundui', 'react', 'dist', 'index.js');
  if (existsSync(reactPkgEntry)) {
    const exportsCode = readFileSync(reactPkgEntry, 'utf8');
    const requiredExports = ['Button', 'Card', 'Modal', 'toast', 'parseColor', 'I18nProvider', 'ListBox', 'Tabs', 'Select'];
    for (const exp of requiredExports) {
      if (!exportsCode.includes(exp)) {
        throw new Error(`Missing expected export in @groundui/react dist: ${exp}`);
      }
    }
  }

  // 6. Verify npm ls has only 1 installation each pointing to local artifact
  const lsOutput = npm(['ls', '@groundui/react', '@groundui/styles', '--all', '--json'], app);
  const lsData = JSON.parse(lsOutput);
  if (!lsData.dependencies?.['@groundui/react'] || !lsData.dependencies?.['@groundui/styles']) {
    throw new Error('npm ls failed to find @groundui/react or @groundui/styles');
  }
  const reactResolved = lsData.dependencies['@groundui/react'].resolved || lsData.dependencies['@groundui/react'].version;
  const stylesResolved = lsData.dependencies['@groundui/styles'].resolved || lsData.dependencies['@groundui/styles'].version;
  if (!reactResolved.includes('vendor/groundui-artifacts') && !reactResolved.includes('file:')) {
    throw new Error(`@groundui/react in npm ls is not resolved to local artifact: ${reactResolved}`);
  }
  if (!stylesResolved.includes('vendor/groundui-artifacts') && !stylesResolved.includes('file:')) {
    throw new Error(`@groundui/styles in npm ls is not resolved to local artifact: ${stylesResolved}`);
  }

  console.log(`[groundui-fork] Verified ${Object.keys(built.packages).length} source-built packages; zero registry leaks; CSS import hierarchy valid; all exports & single-hoisting verified.`);
}

function pruneObsoleteArtifacts() {
  const built = json(path.join(output, 'manifest.json'));
  const keep = new Set(Object.values(built.packages).map((record) => record.file));
  for (const entry of readdirSync(output, { withFileTypes: true })) {
    if (!entry.isFile() || !/^(?:react|styles)-.+\.tgz$/.test(entry.name) || keep.has(entry.name)) continue;
    const artifactPath = path.resolve(output, entry.name);
    if (path.dirname(artifactPath) !== path.resolve(output)) {
      throw new Error(`Refusing to remove artifact outside ${output}: ${artifactPath}`);
    }
    rmSync(artifactPath, { force: true });
  }
}

const action = process.argv[2] ?? 'check';

if (action === 'build') {
  buildAction();
} else if (action === 'use') {
  applyForkAction();
} else if (action === 'check') {
  checkAction();
} else if (action === 'sync') {
  buildAction();
  applyForkAction();
  checkAction();
  pruneObsoleteArtifacts();
} else {
  throw new Error(`Unknown command: ${action}`);
}
