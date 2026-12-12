import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppletConfig {
  projectId: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as FirebaseAppletConfig;
  if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
    throw new Error('Firebase projectId is not configured in firebase-applet-config.json');
  }
  return parsed;
}

const firebaseConfig = loadFirebaseConfig();
const projectId = firebaseConfig.projectId;
const firestoreDatabaseId = firebaseConfig.firestoreDatabaseId || '(default)';
const firebaseWebApiKey = (firebaseConfig.apiKey || '').trim();
const adminApp = getApps().length ? getApp() : initializeApp({ projectId });
const adminAuth = getAuth(adminApp);

const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
const isGeminiKeyConfigured =
  geminiApiKey.length > 10 && geminiApiKey !== 'MY_GEMINI_API_KEY';
const aiClient = isGeminiKeyConfigured
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// Derive 256-bit root key from AES_MASTER_KEY, or deterministically from project runtime context
// so encrypted usernames and vault records decrypt consistently across browsers and server restarts.
const envMasterSecret = (process.env.AES_MASTER_KEY || '').trim();
const isEnvKeyConfigured =
  envMasterSecret.length >= 16 && envMasterSecret !== 'MY_AES_256_MASTER_KEY';
const fallbackSeed = (geminiApiKey || firebaseWebApiKey || projectId).trim();
const rootMasterKey = isEnvKeyConfigured
  ? crypto.createHash('sha256').update(envMasterSecret, 'utf8').digest()
  : Buffer.from(
      crypto.hkdfSync(
        'sha256',
        Buffer.from(fallbackSeed, 'utf8'),
        Buffer.from(`${projectId}:${firestoreDatabaseId}`, 'utf8'),
        Buffer.from('cybershield360-runtime-master-v1', 'utf8'),
        32
      )
    );

function deriveUserAesKey(uid: string): Buffer {
  const derived = crypto.hkdfSync(
    'sha256',
    rootMasterKey,
    Buffer.from(uid, 'utf8'),
    Buffer.from('cybershield360-aes-256-gcm-v1', 'utf8'),
    32
  );
  return Buffer.from(derived);
}

interface EncryptedEnvelope {
  ciphertext: string;
  iv: string;
  tag: string;
}

function encryptAes256Gcm(uid: string, plaintext: string): EncryptedEnvelope {
  const key = deriveUserAesKey(uid);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(uid, 'utf8'));
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
  };
}

function decryptAes256Gcm(uid: string, envelope: EncryptedEnvelope): string {
  const key = deriveUserAesKey(uid);
  const iv = Buffer.from(envelope.iv, 'base64');
  const tag = Buffer.from(envelope.tag, 'base64');
  const ciphertext = Buffer.from(envelope.ciphertext, 'base64');
  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error('Invalid AES-256-GCM envelope dimensions');
  }
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(Buffer.from(uid, 'utf8'));
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

interface AuthedRequest extends Request {
  uid?: string;
  userEmail?: string;
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization Bearer token' });
    return;
  }
  const idToken = header.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Empty Bearer token' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.uid) {
      res.status(401).json({ error: 'Invalid authentication token' });
      return;
    }
    req.uid = decoded.uid;
    req.userEmail = decoded.email || '';
    next();
  } catch {
    res.status(401).json({ error: 'Authentication token verification failed' });
  }
}

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkUsernameLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 15) {
    return false;
  }
  entry.count += 1;
  return true;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/crypto/status', requireAuth, (_req: AuthedRequest, res: Response) => {
    res.json({
      algorithm: 'AES-256-GCM',
      keyDerivation: 'HKDF-SHA256',
      keyConfigured: isEnvKeyConfigured,
      aadBound: true,
    });
  });

  app.post('/api/crypto/encrypt', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.uid;
    if (!uid) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = req.body as { fields?: Record<string, unknown> };
    if (!body || typeof body.fields !== 'object' || body.fields === null || Array.isArray(body.fields)) {
      res.status(400).json({ error: 'Request body must include a fields object' });
      return;
    }
    const entries = Object.entries(body.fields);
    if (entries.length === 0 || entries.length > 10) {
      res.status(400).json({ error: 'Fields count must be between 1 and 10' });
      return;
    }
    const encrypted: Record<string, EncryptedEnvelope> = {};
    for (const [key, value] of entries) {
      if (typeof key !== 'string' || !/^[a-zA-Z0-9_]{1,40}$/.test(key)) {
        res.status(400).json({ error: 'Invalid field key' });
        return;
      }
      if (typeof value !== 'string' || value.length === 0 || value.length > 1024) {
        res.status(400).json({ error: `Field "${key}" must be a non-empty string up to 1024 characters` });
        return;
      }
      encrypted[key] = encryptAes256Gcm(uid, value);
    }
    res.json({ algorithm: 'AES-256-GCM', encrypted });
  });

  app.post('/api/crypto/decrypt', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.uid;
    if (!uid) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = req.body as {
      items?: Array<{ id?: unknown; fields?: Record<string, unknown> }>;
    };
    if (!body || !Array.isArray(body.items) || body.items.length > 100) {
      res.status(400).json({ error: 'Request body must include items array (max 100)' });
      return;
    }

    const results: Array<{
      id: string;
      ok: boolean;
      decrypted?: Record<string, string>;
      error?: string;
    }> = [];

    for (const item of body.items) {
      if (typeof item.id !== 'string' || !item.id || typeof item.fields !== 'object' || item.fields === null) {
        results.push({ id: String(item.id || ''), ok: false, error: 'INVALID_ITEM' });
        continue;
      }
      const decrypted: Record<string, string> = {};
      let failed = false;
      for (const [fieldKey, envRaw] of Object.entries(item.fields)) {
        const env = envRaw as Partial<EncryptedEnvelope> | null;
        if (
          !env ||
          typeof env.ciphertext !== 'string' ||
          typeof env.iv !== 'string' ||
          typeof env.tag !== 'string'
        ) {
          failed = true;
          break;
        }
        try {
          decrypted[fieldKey] = decryptAes256Gcm(uid, {
            ciphertext: env.ciphertext,
            iv: env.iv,
            tag: env.tag,
          });
        } catch {
          failed = true;
          break;
        }
      }
      if (failed) {
        results.push({ id: item.id, ok: false, error: 'KEY_MISMATCH' });
      } else {
        results.push({ id: item.id, ok: true, decrypted });
      }
    }

    res.json({ results });
  });

  app.post('/api/auth/resolve-username-login', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkUsernameLoginRateLimit(clientIp)) {
      res.status(429).json({
        code: 'auth/too-many-requests',
        error: 'Too many login attempts. Please wait a few minutes and try again.',
      });
      return;
    }

    if (!firebaseWebApiKey) {
      res.status(503).json({ error: 'Firebase Web API key is missing in configuration.' });
      return;
    }

    const body = req.body as {
      uid?: unknown;
      password?: unknown;
      emailEnvelope?: Partial<EncryptedEnvelope> | null;
    };

    const uid = typeof body?.uid === 'string' ? body.uid.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const env = body?.emailEnvelope;

    if (
      !/^[a-zA-Z0-9_-]{1,128}$/.test(uid) ||
      !password ||
      password.length > 512 ||
      !env ||
      typeof env.ciphertext !== 'string' ||
      typeof env.iv !== 'string' ||
      typeof env.tag !== 'string'
    ) {
      res.status(400).json({ error: 'Invalid username login payload.' });
      return;
    }

    let email = '';
    try {
      email = decryptAes256Gcm(uid, {
        ciphertext: env.ciphertext,
        iv: env.iv,
        tag: env.tag,
      });
    } catch {
      res.status(401).json({
        code: 'auth/invalid-credential',
        error: 'Unable to verify username credentials.',
      });
      return;
    }

    try {
      const verifyResp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(
          firebaseWebApiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, returnSecureToken: false }),
        }
      );

      if (!verifyResp.ok) {
        const errBody = (await verifyResp.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        const fbCode = errBody?.error?.message || '';
        if (
          fbCode.includes('OPERATION_NOT_ALLOWED') ||
          fbCode.includes('PASSWORD_LOGIN_DISABLED') ||
          fbCode.includes('CONFIGURATION_NOT_FOUND')
        ) {
          res.status(400).json({
            code: fbCode.includes('CONFIGURATION_NOT_FOUND')
              ? 'auth/configuration-not-found'
              : 'auth/operation-not-allowed',
            error: 'Email/Password sign-in provider is not enabled in Firebase Authentication.',
          });
          return;
        }
        if (fbCode.includes('USER_DISABLED')) {
          res.status(403).json({
            code: 'auth/user-disabled',
            error: 'This account has been disabled.',
          });
          return;
        }
        if (fbCode.includes('TOO_MANY_ATTEMPTS')) {
          res.status(429).json({
            code: 'auth/too-many-requests',
            error: 'Too many failed login attempts. Try again later.',
          });
          return;
        }
        res.status(401).json({
          code: 'auth/invalid-credential',
          error: 'Sorry, your username or password was incorrect. Please double-check them.',
        });
        return;
      }

      res.json({ email });
    } catch {
      res.status(502).json({ error: 'Unable to reach authentication verification service.' });
    }
  });

  app.post('/api/auth/request-account-recovery', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkUsernameLoginRateLimit(clientIp)) {
      res.status(429).json({
        code: 'auth/too-many-requests',
        error: 'Too many recovery attempts. Please wait a few minutes and try again.',
      });
      return;
    }

    if (!firebaseWebApiKey) {
      res.status(503).json({ error: 'Firebase Web API key is missing in configuration.' });
      return;
    }

    const body = req.body as {
      uid?: unknown;
      emailEnvelope?: Partial<EncryptedEnvelope> | null;
    };

    const uid = typeof body?.uid === 'string' ? body.uid.trim() : '';
    const env = body?.emailEnvelope;

    if (
      !/^[a-zA-Z0-9_-]{1,128}$/.test(uid) ||
      !env ||
      typeof env.ciphertext !== 'string' ||
      typeof env.iv !== 'string' ||
      typeof env.tag !== 'string'
    ) {
      res.status(400).json({ error: 'Invalid account recovery request.' });
      return;
    }

    let email = '';
    try {
      email = decryptAes256Gcm(uid, {
        ciphertext: env.ciphertext,
        iv: env.iv,
        tag: env.tag,
      });
    } catch {
      res.status(400).json({
        code: 'auth/invalid-credential',
        error: 'Could not resolve encrypted recovery email for this username.',
      });
      return;
    }

    try {
      const oobResp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${encodeURIComponent(
          firebaseWebApiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requestType: 'PASSWORD_RESET', email }),
        }
      );

      if (!oobResp.ok) {
        const errBody = (await oobResp.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        const fbCode = errBody?.error?.message || '';
        if (
          fbCode.includes('OPERATION_NOT_ALLOWED') ||
          fbCode.includes('PASSWORD_LOGIN_DISABLED') ||
          fbCode.includes('CONFIGURATION_NOT_FOUND')
        ) {
          res.status(400).json({
            code: fbCode.includes('CONFIGURATION_NOT_FOUND')
              ? 'auth/configuration-not-found'
              : 'auth/operation-not-allowed',
            error: 'Email/Password sign-in provider is not enabled in Firebase Authentication.',
          });
          return;
        }
        if (fbCode.includes('TOO_MANY_ATTEMPTS')) {
          res.status(429).json({
            code: 'auth/too-many-requests',
            error: 'Too many attempts. Please wait a few minutes and try again.',
          });
          return;
        }
      }

      res.json({ ok: true });
    } catch {
      res.status(502).json({ error: 'Unable to reach email recovery service right now.' });
    }
  });

  app.post('/api/assistant', async (req: Request, res: Response) => {
    if (!aiClient) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      message?: unknown;
      language?: unknown;
      pageContext?: {
        activeView?: unknown;
        viewTitle?: unknown;
        contextSummary?: unknown;
      };
      history?: Array<{ role?: unknown; text?: unknown }>;
    };

    if (!body || typeof body.message !== 'string') {
      res.status(400).json({ error: 'Message text is required.' });
      return;
    }
    const message = body.message.trim();
    if (!message || message.length > 1500) {
      res.status(400).json({ error: 'Message must be between 1 and 1500 characters.' });
      return;
    }

    const language = body.language === 'ur' ? 'ur' : 'en';
    const activeView =
      typeof body.pageContext?.activeView === 'string'
        ? body.pageContext.activeView.slice(0, 60)
        : 'landing';
    const viewTitle =
      typeof body.pageContext?.viewTitle === 'string'
        ? body.pageContext.viewTitle.slice(0, 120)
        : 'CyberShield 360';
    const contextSummary =
      typeof body.pageContext?.contextSummary === 'string'
        ? body.pageContext.contextSummary.slice(0, 1800)
        : '';

    const historyLines = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .filter(
            (h) =>
              h &&
              (h.role === 'user' || h.role === 'assistant') &&
              typeof h.text === 'string' &&
              h.text.trim().length > 0
          )
          .map((h) => `${h.role === 'user' ? 'User' : 'Shield Assistant'}: ${String(h.text).slice(0, 500)}`)
      : [];

    const systemInstruction = [
      'You are Shield Assistant, the built-in cybersecurity advisor inside CyberShield 360.',
      'Be accurate, practical, calm, and concise (around 60–140 words unless step-by-step triage is needed).',
      'Never use markdown headings or raw code fences; write clear, natural paragraphs or short numbered steps so text-to-speech reads cleanly.',
      language === 'ur'
        ? 'Respond strictly in natural, clear Urdu (اردو script) while keeping technical abbreviations like URL, AES-256, SPF, DKIM, 2FA readable.'
        : 'Respond in clear, plain English.',
      'Relevant CyberShield 360 modules you can recommend: Password Manager (AES-256-GCM vault), Breach Checker, MalwareScan, MailGuard, LinkLens (URL analyzer), PhisAware Lab (phishing quiz), and Security Center (TOTP 2FA & identity settings).',
      `Current user screen: ${viewTitle} (${activeView}).`,
      contextSummary ? `Latest screen analysis context:\n${contextSummary}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const fullPrompt = historyLines.length
      ? `Recent conversation:\n${historyLines.join('\n')}\n\nUser question: ${message}`
      : message;

    const callAssistant = async () => {
      return aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: fullPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    };

    try {
      let response;
      try {
        response = await callAssistant();
      } catch (firstErr) {
        const firstMsg = firstErr instanceof Error ? firstErr.message : String(firstErr);
        const isClientError =
          firstMsg.includes('400') ||
          firstMsg.includes('403') ||
          firstMsg.includes('PERMISSION_DENIED') ||
          firstMsg.includes('API_KEY_INVALID') ||
          firstMsg.includes('404');
        if (isClientError) throw firstErr;
        await new Promise((resolve) => setTimeout(resolve, 400));
        response = await callAssistant();
      }

      const reply = (response.text || '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Shield Assistant received an empty response.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Assistant service error';
      console.error('Shield Assistant error:', msg);
      if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Gemini API key was rejected. Check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Assistant quota temporarily reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(502).json({ error: 'Unable to reach Shield Assistant right now.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`CyberShield 360 server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
