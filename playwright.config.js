import { defineConfig, devices } from '@playwright/test';

// Pruebas end-to-end de BG-AquariumReact.
// La web corre en local (Vite) y el backend (auth-service) puede estar en
// EC2: la URL del API se inyecta al front con VITE_API_URL (ver README-E2E.md).
const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5173';

export default defineConfig({
  testDir: './e2e',
  // La BD arranca vacía y los specs dependen del orden (el primer usuario
  // registrado queda ADMIN): corren en serie, un solo worker.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['html', { open: 'never' }], ['list']],
  timeout: 30000,
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
    // Estado limpio entre specs: cada uno maneja su propio localStorage.
    storageState: undefined,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Levanta la web automáticamente si no está corriendo (reuseExistingServer
  // evita duplicarla si ya la levantaste con npm run dev).
  webServer: {
    command: 'npm run dev',
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 60000,
  },
});
