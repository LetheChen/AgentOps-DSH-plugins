/** Standalone DSH browser-client bundle preset for AgentOps plugins. */
import { readFile as readFileAsync } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { basename, dirname, relative, resolve as resolvePath } from 'node:path'
import { transform } from 'lightningcss'

const CSS_INLINE_PREFIX = '\0agentops-css-inline:'
const CSS_STYLE_PREFIX = '\0agentops-css-style:'
const CSS_MODULE_PREFIX = '\0agentops-css-module:'
const CSS_VIRTUAL_SUFFIX = '.mjs'

const CLIENT_EXTERNALS = [
  'react',
  'react-dom',
  'react-dom/client',
  'react/jsx-runtime',
  '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-client-locale',
  '@deepseek-ai/dsh-client-locale/client',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-layout',
  '@deepseek-ai/dsh-client-ui-layout/client',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-primitives/client',
  '@deepseek-ai/dsh-client-ui-renderer',
  '@deepseek-ai/dsh-client-ui-renderer/client',
  '@deepseek-ai/dsh-client-ui-sidebar',
  '@deepseek-ai/dsh-client-ui-sidebar/client',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-ui-slots/client',
]

function packageName(packageDir) {
  return JSON.parse(readFileSync(resolvePath(packageDir, 'package.json'), 'utf8')).name
}

function styleInjectionModule(id, file, css, classMap) {
  const tagId = `${id}/${basename(file)}`
  const lines = [
    `const css = ${JSON.stringify(css)};`,
    `const tagId = ${JSON.stringify(tagId)};`,
    "if (typeof document !== 'undefined' && document.querySelector('style[data-plugin-css=\"' + tagId + '\"]') === null) {",
    "  const tag = document.createElement('style');",
    `  tag.dataset.plugin = ${JSON.stringify(id)};`,
    '  tag.dataset.pluginCss = tagId;',
    '  tag.textContent = css;',
    '  document.head.appendChild(tag);',
    '}',
    classMap === undefined ? 'export {};' : `export default ${JSON.stringify(classMap)};`,
  ]
  return lines.join('\n')
}

function cssPlugin(id) {
  return {
    name: 'agentops-css-inline',
    resolveId(source, importer) {
      if (source.endsWith('.css?inline')) {
        const file = source.slice(0, -'?inline'.length)
        const absolute = importer === undefined ? file : resolvePath(dirname(importer), file)
        return CSS_INLINE_PREFIX + absolute + CSS_VIRTUAL_SUFFIX
      }
      if (source.endsWith('.module.css')) {
        const absolute = importer === undefined ? source : resolvePath(dirname(importer), source)
        return CSS_MODULE_PREFIX + absolute + CSS_VIRTUAL_SUFFIX
      }
      if (source.endsWith('.css')) {
        const absolute = importer === undefined ? source : resolvePath(dirname(importer), source)
        return CSS_STYLE_PREFIX + absolute + CSS_VIRTUAL_SUFFIX
      }
      return null
    },
    async load(virtualId) {
      if (virtualId.startsWith(CSS_INLINE_PREFIX)) {
        const file = virtualId.slice(CSS_INLINE_PREFIX.length, -CSS_VIRTUAL_SUFFIX.length)
        return `export default ${JSON.stringify(await readFileAsync(file, 'utf8'))};`
      }
      if (virtualId.startsWith(CSS_STYLE_PREFIX)) {
        const file = virtualId.slice(CSS_STYLE_PREFIX.length, -CSS_VIRTUAL_SUFFIX.length)
        const source = await readFileAsync(file)
        const { code } = transform({
          filename: relative(process.cwd(), file).split('\\').join('/'),
          code: source,
          minify: true,
          targets: { chrome: 90 << 16, firefox: 100 << 16, safari: 13 << 16, edge: 90 << 16 },
        })
        return styleInjectionModule(id, file, code.toString())
      }
      if (virtualId.startsWith(CSS_MODULE_PREFIX)) {
        const file = virtualId.slice(CSS_MODULE_PREFIX.length, -CSS_VIRTUAL_SUFFIX.length)
        const source = await readFileAsync(file)
        const { code, exports: cssExports } = transform({
          filename: relative(process.cwd(), file).split('\\').join('/'),
          code: source,
          cssModules: { pattern: '[hash]_[local]' },
          minify: true,
          targets: { chrome: 90 << 16, firefox: 100 << 16, safari: 13 << 16, edge: 90 << 16 },
        })
        const classMap = {}
        for (const [local, exported] of Object.entries(cssExports ?? {})) classMap[local] = exported.name
        return styleInjectionModule(id, file, code.toString(), classMap)
      }
      return null
    },
  }
}

/** Create host and browser configs for one package. */
export function clientBundle(packageDir, hostEntry, clientEntry) {
  const id = packageName(packageDir)
  return [
    {
      entry: [hostEntry],
      outDir: 'lib',
      format: ['esm'],
      platform: 'node',
      target: 'es2024',
      fixedExtension: false,
      dts: false,
      clean: false,
    },
    {
      entry: { client: clientEntry },
      outDir: 'lib',
      format: 'cjs',
      platform: 'browser',
      target: 'es2022',
      dts: false,
      sourcemap: false,
      clean: false,
      external: CLIENT_EXTERNALS,
      noExternal: (source) => (CLIENT_EXTERNALS.includes(source) ? undefined : true),
      define: {
        'process.env.NODE_ENV': JSON.stringify('production'),
        'import.meta.env.MODE': JSON.stringify('production'),
        'import.meta.env': JSON.stringify({ MODE: 'production' }),
      },
      plugins: [cssPlugin(id)],
      outputOptions: {
        entryFileNames: 'client.js',
        banner: `window.__ModuleLoader__.load({ id: ${JSON.stringify(id)}, factory: (require) => {`,
        footer: 'return module.exports; } });',
        intro: 'var module = { exports: {} }; var exports = module.exports;',
      },
    },
  ]
}
