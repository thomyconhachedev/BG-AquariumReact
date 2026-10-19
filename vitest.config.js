import { defineConfig } from 'vitest/config'

// Config usada exclusivamente por `npm run test:coverage` para generar el
// informe de cobertura (V8). Las pruebas unitarias en sí corren en
// Jasmine + Karma (`npm test`) sobre los mismos archivos *.test.jsx.
export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.test.jsx'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov', 'json-summary'],
      reportsDirectory: 'coverage',
      include: ['src/**/*.{js,jsx}'],
      exclude: [
        'src/**/*.test.jsx',
        'src/main.jsx',
        'src/data/products.js',
        'src/styles/**',
      ],
    },
  },
})
