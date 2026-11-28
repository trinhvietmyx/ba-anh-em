import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const proxy = {
  '/api/v1': process.env.BAE_API_ORIGIN ?? 'http://127.0.0.1:8000',
};

export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
  preview: { host: '127.0.0.1', strictPort: true },
});
