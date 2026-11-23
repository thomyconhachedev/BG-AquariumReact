// Configuración de Karma + Jasmine para pruebas unitarias en navegador real.
// El bundling del JSX lo realiza esbuild (mismo motor que usa Vite).
const fs = require('node:fs')

// Detecta un navegador Chromium disponible (Chrome o Edge) para ChromeHeadless.
if (!process.env.CHROME_BIN) {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ]
  process.env.CHROME_BIN = candidates.find((p) => fs.existsSync(p)) || candidates[0]
}

// karma-esbuild normaliza el nombre del entry-point a ".js". Este plugin
// reescribe ese entry (*.test.js) al archivo real (*.test.jsx) del proyecto.
const resolveJsxTestEntryPlugin = {
  name: 'resolve-jsx-test-entry',
  setup(build) {
    build.onResolve({ filter: /\.test\.js$/ }, (args) => {
      const candidate = args.path.replace(/\.test\.js$/, '.test.jsx')
      if (candidate !== args.path && fs.existsSync(candidate)) {
        return { path: candidate }
      }
      return null
    })
  },
}

module.exports = function (config) {
  config.set({
    basePath: '',
    frameworks: ['jasmine'],
    files: [{ pattern: 'src/**/*.test.jsx', watched: false }],
    preprocessors: { 'src/**/*.test.jsx': ['esbuild'] },
    esbuild: {
      jsx: 'automatic',
      target: 'es2020',
      sourcemap: 'inline',
      singleBundle: false,
      define: { 'process.env.NODE_ENV': '"test"' },
      // src/api/authApi.js lee import.meta.env para VITE_API_URL; bajo esbuild
      // (formato iife) import.meta se vacía y el código cae al fallback. Se
      // silencia solo ese aviso para no ensuciar la salida de las pruebas.
      logOverride: { 'empty-import-meta': 'silent' },
      plugins: [resolveJsxTestEntryPlugin],
      loader: {
        '.css': 'empty',
        '.svg': 'dataurl',
        '.jpg': 'dataurl',
        '.png': 'dataurl',
      },
    },
    plugins: [
      'karma-jasmine',
      'karma-chrome-launcher',
      'karma-esbuild',
      'karma-coverage',
    ],
    reporters: ['progress'],
    port: 9876,
    colors: true,
    logLevel: config.LOG_INFO,
    autoWatch: true,
    browsers: ['ChromeHeadlessNoSandbox'],
    customLaunchers: {
      ChromeHeadlessNoSandbox: {
        base: 'ChromeHeadless',
        flags: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
      },
    },
    singleRun: false,
    concurrency: 1,
  })
}
