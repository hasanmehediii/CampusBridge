import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const { CAMPUSBRIDGE_API_URL = 'http://localhost:8080' } = loadEnv(
    mode,
    process.cwd(),
    'CAMPUSBRIDGE_',
  );

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': CAMPUSBRIDGE_API_URL,
        '/actuator/health': CAMPUSBRIDGE_API_URL,
      },
    },
  };
});
