import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// The frontend talks only to the dashboard service (master 11.4, port 8200 by default).
// BITMESH_DASHBOARD_URL is the master 9.3 variable; the dev server (port 5173) proxies /api, including the live WebSocket.
const dashboard = process.env.BITMESH_DASHBOARD_URL ?? 'http://127.0.0.1:8200';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: dashboard, ws: true, changeOrigin: true } },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./shared/test-setup.ts'],
    include: ['**/*.test.{ts,tsx}'],
    exclude: ['node_modules', 'dist'],
  },
});
