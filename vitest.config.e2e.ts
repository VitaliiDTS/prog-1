import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      ORDER_AUTO_PROGRESS: 'false',
      MONOBANK_TOKEN: '',
      OSRM_URL: '',
      PAYMENT_CHECK_SECONDS: '0',
    },
  },
});
