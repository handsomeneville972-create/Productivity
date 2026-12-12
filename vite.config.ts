import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'NEXT_PUBLIC_']);
  const processEnvDefines: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    processEnvDefines[`process.env.${key}`] = JSON.stringify(value);
  }

  return {
    plugins: [react(), tailwindcss()],
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    define: processEnvDefines,
    // The design reference build in _bundle-3 is not part of the app, so keep
    // the dependency scan and the watcher away from it.
    optimizeDeps: { entries: ['index.html'] },
    server: {
      watch: { ignored: ['**/_bundle-3/**', '**/dist/**'] },
      // Optional: VITE_API_PROXY=http://127.0.0.1:5200 forwards /api to a local
      // handler runner. HMR stays off there, because the proxy breaks its socket.
      proxy: process.env.VITE_API_PROXY
        ? { '/api': { target: process.env.VITE_API_PROXY, changeOrigin: true } }
        : undefined,
      hmr: process.env.VITE_API_PROXY ? false : undefined,
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  };
})
