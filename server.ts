import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import setsHandler from './api/sets.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '2mb' }));

  app.all('/api/sets', async (req, res) => {
    try {
      await setsHandler(
        {
          method: req.method,
          query: req.query as Record<string, string | string[] | undefined>,
          body: req.body,
        },
        res
      );
    } catch {
      if (!res.headersSent) {
        res.status(500).json({ error: '서버 처리 중 오류가 발생했습니다.' });
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`ClassDeck server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
