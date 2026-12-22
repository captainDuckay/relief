// Bundles the desktop for an engine without a browser: ngc for the templates, esbuild for the rest.
// `--shell` builds the one that hosts real applications, `--showcase` the page with most of the library.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const out = resolve(process.argv[2] ?? join(here, 'dist'));
const require = createRequire(join(repo, 'package.json'));
const esbuild = require('esbuild');
const babel = require('@babel/core');
const { createEs2015LinkerPlugin } = await import(
  join(repo, 'node_modules/@angular/compiler-cli/linker/babel/index.mjs').replace(
    /index\.mjs$/,
    existsSync(join(repo, 'node_modules/@angular/compiler-cli/bundles/linker/babel/index.js'))
      ? '../../bundles/linker/babel/index.js'
      : 'index.mjs',
  )
);

const shell = process.argv.includes('--shell');
const entry = shell ? 'linux/main' : process.argv.includes('--showcase') ? 'showcase' : 'main';
if (shell) {
  const html = readFileSync(join(repo, 'src/app/os/os.html'), 'utf8');
  const at = html.indexOf('    <div class="notes">');
  if (at < 0) throw new Error('os.html no longer has the place where applications go');
  writeFileSync(
    join(here, 'linux/shell.gen.html'),
    `${html.slice(0, at)}    @for (application of _applications(); track application.id) {
      <app-application-window [application]="application" />
    }

${html.slice(at)}`,
  );
}

mkdirSync(out, { recursive: true });
const config = join(out, 'tsconfig.json');
writeFileSync(
  config,
  JSON.stringify({
    extends: join(repo, 'tsconfig.json'),
    compilerOptions: {
      outDir: join(out, 'js'),
      rootDir: repo,
      types: [],
      target: 'ES2022',
      module: 'ES2022',
      moduleResolution: 'bundler',
      allowImportingTsExtensions: true,
      rewriteRelativeImportExtensions: true,
      typeRoots: [],
      strict: false,
      noImplicitOverride: false,
      noPropertyAccessFromIndexSignature: false,
    },
    files: [join(here, 'desk.ts'), join(here, `${entry}.ts`), join(here, 'stage/painter.ts')],
    references: [],
  }),
);
execFileSync(
  process.execPath,
  [join(repo, 'node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js'), '-p', config],
  { stdio: 'inherit' },
);

const css = ['src/lib/relief/styles/relief.css', 'src/styles.css']
  .map((f) => readFileSync(join(repo, f), 'utf8').replace(/@import[^;]+;/, ''))
  .join('\n');
const linker = {
  name: 'angular-linker',
  setup(b) {
    b.onLoad({ filter: /node_modules\/@angular\/.*\.mjs$/ }, (a) => {
      const code = readFileSync(a.path, 'utf8');
      if (!code.includes('ɵɵngDeclare')) return { contents: code, loader: 'js' };
      const done = babel.transformSync(code, {
        filename: a.path,
        configFile: false,
        babelrc: false,
        compact: false,
        plugins: [
          createEs2015LinkerPlugin({
            linkerJitMode: false,
            fileSystem: {
              resolve,
              exists: existsSync,
              dirname,
              relative: (f, t) => t,
              readFile: (p) => readFileSync(p, 'utf8'),
            },
            logger: { level: 1, debug() {}, info() {}, warn() {}, error() {} },
          }),
        ],
      });
      return { contents: done.code, loader: 'js' };
    });
    b.onResolve({ filter: /core\/painter(\.js)?$|^\.\/painter(\.js)?$/ }, (a) =>
      a.importer.includes('/src/lib/relief/')
        ? { path: join(out, 'js/research/linux-desktop/stage/painter.js') }
        : undefined,
    );
  },
};
const r = await esbuild.build({
  entryPoints: [join(out, `js/research/linux-desktop/${entry}.js`)],
  outfile: join(out, 'desk.js'),
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: process.argv.includes('--minify'),
  nodePaths: [join(repo, 'node_modules')],
  plugins: [linker],
  metafile: true,
  legalComments: 'none',
  define: {
    ngDevMode: 'false',
    ngJitMode: 'false',
    ngI18nClosureMode: 'false',
    ngServerMode: 'false',
    RELIEF_CSS: JSON.stringify(css),
  },
});
const size = Object.values(r.metafile.outputs)[0].bytes;
const by = {};
for (const [f, i] of Object.entries(Object.values(r.metafile.outputs)[0].inputs)) {
  const k = f.includes('@angular')
    ? 'angular'
    : f.includes('research')
      ? 'stage'
      : f.includes('/src/app')
        ? 'desktop app'
        : f.includes('/src/lib')
          ? 'relief'
          : 'other';
  by[k] = (by[k] ?? 0) + i.bytesInOutput;
}
console.log('desk.js', size, by);
