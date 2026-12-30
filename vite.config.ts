import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function htmlFallbackPlugin() {
  return {
    name: 'html-fallback-plugin',
    configureServer(server: any) {
      server.middlewares.use((req: any, res: any, next: any) => {
        // If direct navigation in browser address bar (text/html request) hits a source file (.tsx, .ts, etc.), redirect to root
        if (req.headers.accept?.includes('text/html') && req.url && (req.url.endsWith('.tsx') || req.url.endsWith('.ts') || req.url.includes('App'))) {
          req.url = '/';
        }
        next();
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    base: './',
    plugins: [htmlFallbackPlugin(), react()],
    define: {
      'process.env': {
        VITE_BACKEND_URL: JSON.stringify(process.env.VITE_BACKEND_URL || env.VITE_BACKEND_URL || 'http://localhost:4001'),
        RAZORPAY_KEY_ID: JSON.stringify(process.env.RAZORPAY_KEY_ID || env.RAZORPAY_KEY_ID || ''),
        SUPABASE_URL: JSON.stringify(process.env.SUPABASE_URL || env.SUPABASE_URL || ''),
        SUPABASE_ANON_KEY: JSON.stringify(process.env.SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || '')
      }
    },
    appType: 'spa',
    server: {
      port: 4000,
      historyApiFallback: true
    },
    build: {
      outDir: 'dist',
    }
  };
});