import { defineConfig } from 'vite';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  resolve: {
    alias: { '@': resolve(__dirname, './src') },
  },
  server: {
    host: true,          // cho phép truy cập từ ngoài (LAN/Ngrok)
    port: 3000,
    open: true,
    cors: true,
    allowedHosts: [
      'cotangential-angle-clannishly.ngrok-free.dev',
    ],
    // Nếu HMR không kết nối qua ngrok, bật đoạn dưới:
    // hmr: {
    //   host: 'cotangential-angle-clannishly.ngrok-free.dev',
    //   clientPort: 443,
    //   protocol: 'wss',
    // },
  },
  preview: {
    host: true,
    port: 4173,
    cors: true,
    allowedHosts: [
      'cotangential-angle-clannishly.ngrok-free.dev',
    ],
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    sourcemap: true,
  },
});
