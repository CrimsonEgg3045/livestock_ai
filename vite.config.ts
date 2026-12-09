import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      {
        name: 'local-api-analyze-livestock-image',
        configureServer(server) {
          server.middlewares.use('/api/analyze-livestock-image', async (req, res) => {
            if (!process.env.GEMINI_API_KEY && env.GEMINI_API_KEY) {
              process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
            }
            if (!process.env.SUPABASE_URL && (env.SUPABASE_URL || env.VITE_SUPABASE_URL)) {
              process.env.SUPABASE_URL = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
            }
            if (!process.env.SUPABASE_ANON_KEY && (env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY)) {
              process.env.SUPABASE_ANON_KEY = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
            }

            let rawBody = '';
            req.on('data', (chunk) => {
              rawBody += chunk;
            });
            req.on('end', async () => {
              try {
                // @ts-expect-error JS Vercel handler module has no .d.ts declaration
                const { default: handler } = await import('./api/analyze-livestock-image.js');
                const parsedBody = rawBody ? JSON.parse(rawBody) : {};
                const mockReq = {
                  method: req.method,
                  headers: req.headers,
                  body: parsedBody,
                };
                const mockRes = {
                  status(code: number) {
                    res.statusCode = code;
                    return this;
                  },
                  setHeader(k: string, v: string | string[]) {
                    res.setHeader(k, v);
                    return this;
                  },
                  json(payload: unknown) {
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify(payload));
                  },
                };
                await handler(mockReq, mockRes);
              } catch (err: unknown) {
                const message = err instanceof Error ? err.message : 'Local API handler error';
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: message }));
              }
            });
          });
        },
      },
    ],
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
    },
  };
})
