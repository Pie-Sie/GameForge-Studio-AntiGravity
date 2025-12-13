import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: 'localhost',
        proxy: {
          '/api': {
            target: 'http://localhost:3002',
            changeOrigin: true,
          },
          '/health': {
            target: 'http://localhost:3002',
            changeOrigin: true,
          }
        }
      },
  // Exclude the entry file from React Fast Refresh to avoid harmless HMR warnings
  plugins: [
    react({ exclude: [/index\.tsx$/] })
  ],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, './src'),
        }
      }
    };
});
