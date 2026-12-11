import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production' || Boolean(process.env.K_SERVICE);

// Load Firebase web config for Identity Toolkit token lookup (no private IAM secrets required)
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = fs.existsSync(firebaseConfigPath)
  ? (JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8')) as {
      apiKey?: string;
      projectId?: string;
      firestoreDatabaseId?: string;
    })
  : {};

const BOOTSTRAPPED_OWNER_EMAIL = 'thimirasasmitha13@gmail.com';
const UPLOADS_DIR = path.resolve(__dirname, 'public', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Currency Exchange Cache (Base: USD)
// ---------------------------------------------------------------------------
interface CachedRatesPayload {
  base: 'USD';
  rates: Record<string, number>;
  source: 'live' | 'cached' | 'fallback';
  updatedAt: string;
  fetchedAtMs: number;
}

const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  LKR: 298.5,
  EUR: 0.92,
  GBP: 0.79,
  AUD: 1.54,
  SGD: 1.34,
  AED: 3.67,
};

let currencyCache: CachedRatesPayload | null = null;
const CURRENCY_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

async function fetchLiveExchangeRates(): Promise<CachedRatesPayload> {
  const now = Date.now();
  if (currencyCache && now - currencyCache.fetchedAtMs < CURRENCY_CACHE_TTL_MS) {
    return { ...currencyCache, source: 'cached' };
  }

  const supportedCodes = Object.keys(FALLBACK_RATES);
  const endpoints = [
    'https://open.er-api.com/v6/latest/USD',
    'https://api.frankfurter.app/latest?from=USD',
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        signal: AbortSignal.timeout(4500),
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) continue;
      const json = (await response.json()) as {
        rates?: Record<string, number>;
        time_last_update_utc?: string;
      };
      if (json.rates && typeof json.rates === 'object') {
        const filtered: Record<string, number> = { USD: 1 };
        for (const code of supportedCodes) {
          const val = json.rates[code];
          filtered[code] =
            typeof val === 'number' && Number.isFinite(val) && val > 0
              ? Number(val.toFixed(4))
              : FALLBACK_RATES[code];
        }
        currencyCache = {
          base: 'USD',
          rates: filtered,
          source: 'live',
          updatedAt: new Date().toISOString(),
          fetchedAtMs: now,
        };
        return currencyCache;
      }
    } catch {
      // Try next FX provider or fall back gracefully
    }
  }

  return {
    base: 'USD',
    rates: { ...FALLBACK_RATES },
    source: 'fallback',
    updatedAt: new Date().toISOString(),
    fetchedAtMs: now,
  };
}

// ---------------------------------------------------------------------------
// Backend Admin Authorization Middleware (Firebase ID Token + Firestore Check)
// ---------------------------------------------------------------------------
interface VerifiedAdmin {
  uid: string;
  email: string;
}

interface AuthedRequest extends Request {
  adminUser?: VerifiedAdmin;
}

async function verifyFirebaseAdminToken(idToken: string): Promise<VerifiedAdmin | null> {
  const apiKey = firebaseConfig.apiKey;
  if (!apiKey || !idToken || idToken.length > 4096) return null;

  try {
    // 1. Cryptographically verify ID token via Firebase Identity Toolkit accounts:lookup
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!lookupRes.ok) return null;
    const lookupData = (await lookupRes.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        disabled?: boolean;
      }>;
    };
    const user = lookupData.users?.[0];
    if (!user || !user.localId || !user.email || !user.emailVerified || user.disabled) {
      return null;
    }

    // 2. Bootstrapped owner check
    if (user.email.toLowerCase() === BOOTSTRAPPED_OWNER_EMAIL) {
      return { uid: user.localId, email: user.email };
    }

    // 3. Otherwise verify active admin record via Firestore REST API using caller's ID token
    const projectId = firebaseConfig.projectId;
    const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
    if (!projectId) return null;

    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId,
    )}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(
      user.localId,
    )}`;

    const adminDocRes = await fetch(docUrl, {
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!adminDocRes.ok) return null;

    const docJson = (await adminDocRes.json()) as {
      fields?: { status?: { stringValue?: string } };
    };
    if (docJson.fields?.status?.stringValue !== 'active') {
      return null;
    }

    return { uid: user.localId, email: user.email };
  } catch {
    return null;
  }
}

async function requireAdminAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid authorization token.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const verified = await verifyFirebaseAdminToken(token);
  if (!verified) {
    res.status(403).json({ error: 'Forbidden: verified administrator privileges required.' });
    return;
  }
  req.adminUser = verified;
  next();
}

// ---------------------------------------------------------------------------
// App Initialization
// ---------------------------------------------------------------------------
async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  // Serve locally uploaded media cleanly
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

  // Health probe
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // Public Live Currency Exchange Rates (Server-Cached Proxy)
  app.get('/api/exchange-rates', async (_req: Request, res: Response) => {
    const payload = await fetchLiveExchangeRates();
    res.json({
      base: payload.base,
      rates: payload.rates,
      source: payload.source,
      updatedAt: payload.updatedAt,
    });
  });

  // Protected Admin Session Verification Endpoint
  app.get('/api/admin/verify', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    res.json({
      authorized: true,
      uid: req.adminUser?.uid,
      email: req.adminUser?.email,
    });
  });

  // Protected Admin Media Upload Endpoint (Base64 Image with Magic-Byte Validation + Path Confinement)
  app.post('/api/media/upload', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    try {
      const body = req.body as {
        fileName?: unknown;
        dataUrl?: unknown;
      };

      if (typeof body.dataUrl !== 'string' || typeof body.fileName !== 'string') {
        res.status(400).json({ error: 'Invalid upload payload.' });
        return;
      }

      const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
        body.dataUrl,
      );
      if (!match) {
        res.status(400).json({ error: 'Only JPEG, PNG, and WebP images are supported.' });
        return;
      }

      const mimeType = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
        res.status(400).json({ error: 'Image file must be under 4 MB.' });
        return;
      }

      // Verify image magic bytes
      const isJpeg = mimeType === 'image/jpeg' && buffer[0] === 0xff && buffer[1] === 0xd8;
      const isPng =
        mimeType === 'image/png' &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47;
      const isWebp =
        mimeType === 'image/webp' &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';

      if (!isJpeg && !isPng && !isWebp) {
        res.status(400).json({ error: 'Image signature mismatch.' });
        return;
      }

      const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
      const safeStem = body.fileName
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 40) || 'media';
      const generatedName = `${safeStem}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, generatedName);

      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination path.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({
        url: `/uploads/${generatedName}`,
        storagePath: `uploads/${generatedName}`,
        mimeType,
        sizeBytes: buffer.length,
      });
    } catch {
      res.status(500).json({ error: 'Unable to save image file.' });
    }
  });

  // Protected Admin Notification Dispatch Preview (Email / WhatsApp Readiness)
  app.post('/api/notifications/preview', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    const body = req.body as {
      channel?: unknown;
      referenceCode?: unknown;
      customerName?: unknown;
      summaryText?: unknown;
      recipient?: unknown;
    };

    const channel = body.channel === 'whatsapp' ? 'whatsapp' : 'email';
    const ref = typeof body.referenceCode === 'string' ? body.referenceCode.slice(0, 32) : 'CH-PREVIEW';
    const name = typeof body.customerName === 'string' ? body.customerName.slice(0, 100) : 'Guest';
    const summary = typeof body.summaryText === 'string' ? body.summaryText.slice(0, 400) : '';
    const recipient = typeof body.recipient === 'string' ? body.recipient.slice(0, 120) : '';

    const message = `Ceylon Horizon Concierge (${ref}): Hello ${name}, your Sri Lankan itinerary dossier is ready. ${summary}`.trim();
    const digitsOnly = recipient.replace(/[^0-9]/g, '');
    const actionLink =
      channel === 'whatsapp'
        ? `https://wa.me/${digitsOnly}?text=${encodeURIComponent(message)}`
        : `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
            `Ceylon Horizon Itinerary ${ref}`,
          )}&body=${encodeURIComponent(message)}`;

    res.json({
      channel,
      formattedMessage: message,
      dispatchUrl: actionLink,
      preparedBy: req.adminUser?.email,
      preparedAt: new Date().toISOString(),
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ceylon Horizon server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Ceylon Horizon server:', err);
  process.exit(1);
});
