const fs = require('node:fs');
const path = require('node:path');
const postcss = require('postcss');

const quotedImport = /^(["'])([^"']+)\1(.*)$/s;
const relativeImport = (from, to) => {
  const relative = path.relative(from, to).replaceAll('\\', '/');
  return relative.startsWith('.') ? relative : `./${relative}`;
};

// Run before Tailwind so its dependency messages watch the actual source files.
module.exports = () => ({
  postcssPlugin: 'groundui-development-source',
  Once(root, {result}) {
    const input = root.source?.input.file;
    if (!input) return;
    // Turbopack relocates this plugin into .next; anchor paths to the input CSS.
    let project = path.dirname(input);
    while (!fs.existsSync(path.join(project, 'scripts/groundui-dev.mjs'))) {
      const parent = path.dirname(project);
      if (parent === project) return;
      project = parent;
    }
    const packages = path.resolve(project, '../vendor/groundui/packages');
    const styles = path.join(packages, 'styles');
    const base = path.dirname(input);
    let usesGroundUI = false;

    root.walkAtRules('import', (rule) => {
      const match = rule.params.match(quotedImport);
      if (!match) return;
      const [, , id, suffix] = match;
      if (id === '@groundui/styles' || id === '@groundui/styles/css' || id === '@groundui/react/styles') {
        usesGroundUI = true;
        const entry = path.join(styles, 'index.css');
        const source = postcss.parse(fs.readFileSync(entry, 'utf8'), {from: entry});
        source.walkAtRules(/^(import|reference|source)$/, (nested) => {
          const imported = nested.params.match(quotedImport);
          if (imported && imported[2].startsWith('.')) {
            const resolvedFile = path.resolve(styles, imported[2]);
            nested.params = `"${relativeImport(base, resolvedFile)}"${imported[3]}`;
            if (fs.existsSync(resolvedFile) && fs.statSync(resolvedFile).isFile()) {
              result.messages.push({type: 'dependency', plugin: 'groundui-development-source', file: resolvedFile, parent: input});
              const dir = path.dirname(resolvedFile);
              if (path.basename(resolvedFile) === 'index.css' && fs.existsSync(dir)) {
                for (const child of fs.readdirSync(dir)) {
                  const childPath = path.join(dir, child);
                  if (child.endsWith('.css') && fs.statSync(childPath).isFile()) {
                    result.messages.push({type: 'dependency', plugin: 'groundui-development-source', file: childPath, parent: input});
                  }
                }
              }
            }
          }
        });
        // Bare Tailwind imports resolve from the app, avoiding a second vendor runtime.
        if (suffix.trim()) {
          throw rule.error('Use an unqualified @import "@groundui/styles" in development.');
        }
        rule.replaceWith(...source.nodes);
        result.messages.push({type: 'dependency', plugin: 'groundui-development-source', file: entry, parent: input});
      } else if (id.startsWith('@groundui/styles/')) {
        usesGroundUI = true;
        let subpath = id.slice('@groundui/styles/'.length);
        if (subpath === 'base') subpath = 'base/base.css';
        else if (['utilities', 'variants', 'themes/default'].includes(subpath)) subpath += '/index.css';
        const file = path.resolve(styles, subpath);
        if (!file.startsWith(styles + path.sep) || !fs.existsSync(file)) {
          throw rule.error(`Unknown GroundUI CSS source: ${id}`);
        }
        rule.params = `"${relativeImport(base, file)}"${suffix}`;
      }
    });

    if (usesGroundUI) {
      for (const pkg of ['react', 'styles']) {
        root.append(postcss.atRule({name: 'source', params: `"${relativeImport(base, path.join(packages, pkg, 'src'))}"`}));
      }
    }
  },
});
module.exports.postcss = true;
