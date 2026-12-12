import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

let cachedServerAi: { key: string; client: GoogleGenAI } | null = null;

function getServerAi(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Add a billing-enabled API key in Settings > Secrets to launch Genie 4 live worlds.',
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 503;
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  if (cachedServerAi && cachedServerAi.key === apiKey) {
    return cachedServerAi.client;
  }

  const client = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
  cachedServerAi = { key: apiKey, client };
  return client;
}

function classifyApiError(err: unknown): {
  status: number;
  code: string;
  message: string;
} {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const statusMatch = rawMessage.match(/\b(400|401|403|404|429|500|503)\b/);
  const explicitStatus =
    typeof err === 'object' && err !== null && 'statusCode' in err
      ? Number((err as { statusCode?: number }).statusCode)
      : typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: number }).status)
        : undefined;

  const status = explicitStatus || (statusMatch ? Number(statusMatch[1]) : 500);

  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === 'MISSING_API_KEY'
  ) {
    return { status: 503, code: 'MISSING_API_KEY', message: rawMessage };
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|FreeTier/i.test(rawMessage)) {
    return {
      status: 429,
      code: 'PAID_KEY_REQUIRED',
      message:
        'Genie 4 requires a billing-enabled API key. Select a paid API key in Settings > Secrets to launch real-time playable worlds.',
    };
  }

  if (status === 401 || status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMessage)) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message:
        'Your API key could not access Genie 4 (models/genie-4). Verify your billing-enabled API key in Settings > Secrets.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    code: 'GENIE_SESSION_ERROR',
    message: rawMessage || 'Unable to initialize Genie 4 live world session.',
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/genie/session', async (_req, res) => {
    try {
      const serverAi = getServerAi();
      const interaction = await serverAi.interactions.create({
        model: 'models/genie-4',
        api_version: 'v1beta',
      });

      if (!interaction.id) {
        res.status(502).json({
          code: 'INVALID_INTERACTION',
          error: 'Genie 4 did not return an interaction ID.',
        });
        return;
      }

      const tokenResp = await serverAi.interactions.authTokens.create(interaction.id, {
        api_version: 'v1beta',
      });

      if (!tokenResp.auth_token) {
        res.status(502).json({
          code: 'INVALID_TOKEN',
          error: 'Genie 4 did not return an ephemeral auth token.',
        });
        return;
      }

      res.json({
        interactionId: interaction.id,
        authToken: tokenResp.auth_token,
      });
    } catch (err) {
      const classified = classifyApiError(err);
      res.status(classified.status).json({
        code: classified.code,
        error: classified.message,
      });
    }
  });

  const httpServer = http.createServer(app);
  let viteServer: { close: () => Promise<void> } | null = null;

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        watch: hmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    viteServer = vite;
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    const finalize = () => {
      httpServer.close(() => process.exit(0));
    };
    if (viteServer) {
      void viteServer.close().finally(finalize);
    } else {
      finalize();
    }
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
