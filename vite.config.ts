import { defineConfig } from 'vite';

export default defineConfig({
<<<<<<< HEAD
=======
  base: '/3D-Rubik-s-Cube-solver/',
>>>>>>> ed7811f2276925dc1af3a8cb24be514ab1c40ea0
  server: {
    port: 5000,
    host: '0.0.0.0',
    allowedHosts: true,
    hmr: {
      overlay: true,
      path: '/hot/vite-hmr',
      port: 6000,
      clientPort: 443,
      timeout: 30000,
    },
    watch: {
      usePolling: true,
      interval: 100,
    }
  },
});
