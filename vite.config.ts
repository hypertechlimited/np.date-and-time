import { defineConfig } from 'vite';

export default defineConfig({
  base: '/np.date-and-time/',
  build: {
    lib: {
      entry: 'src/index.ts',
      name: 'NmitiCore',
      formats: ['es'],
      fileName: 'index',
    },
    rollupOptions: {
      external: [],
    },
  },
  test: {
    globals: true,
    environment: 'node',
  },
});
