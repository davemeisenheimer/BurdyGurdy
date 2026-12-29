import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { cache } from './cache';
import birdsRouter from './routes/birds';
import quizRouter from './routes/quiz';
import friendsRouter from './routes/friends';
import proxyRouter from './routes/proxy';
import adminRouter from './routes/admin';
import feedbackRouter from './routes/feedback';
import mailoutRouter from './routes/mailout';
import idTipRouter from './routes/idTip';
import { requestTiming } from './lib/requestTiming';
import { securityHeaders } from './lib/securityHeaders';

dotenv.config();

const app = express();
const PORT = process.env.PORT ?? 3001;

app.disable('x-powered-by');
app.use(securityHeaders);

const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',').map(s => s.trim());
app.use(cors({ origin: allowedOrigins }));
// Signed-in quiz requests carry the user's palette/history/mastery keys, which outgrow the 100kb
// default for players with a long history (413 Payload Too Large).
app.use(express.json({ limit: '2mb' }));
app.use(requestTiming);

app.use('/api/birds', birdsRouter);
app.use('/api/quiz', quizRouter);
app.use('/api/friends', friendsRouter);
app.use('/api/proxy', proxyRouter);
app.use('/api/admin', adminRouter);
app.use('/api/feedback', feedbackRouter);
app.use('/api/mailout', mailoutRouter);
app.use('/api/id-tip', idTipRouter);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Secret cache-clear endpoint - token must match ADMIN_TOKEN env var
app.post('/api/admin/cache-clear', (req, res) => {
  const token = process.env.ADMIN_TOKEN;
  if (!token || req.query.token !== token) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  cache.clear();
  res.json({ ok: true, message: 'Server cache cleared' });
});

// Serve frontend in production only - in dev, the Vite dev server (localhost:5173) serves
// the app and proxies /api here, so this must not shadow it with a stale local build.
if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.join(__dirname, '../../frontend/dist');
  app.use(express.static(frontendDist));
  app.get('*', (_req, res) => res.sendFile(path.join(frontendDist, 'index.html')));
}

app.listen(PORT, () => {
  console.log(`BurdyGurdy backend running on http://localhost:${PORT}`);
  console.log('Env check - RESEND_API_KEY:', process.env.RESEND_API_KEY ? 'SET' : 'MISSING');
  console.log('Env check - SUPABASE_URL:', process.env.SUPABASE_URL ? 'SET' : 'MISSING');
  console.log('Env check - SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? 'SET' : 'MISSING');
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  console.log('Env check - ANTHROPIC_API_KEY:', anthropicKey ? `SET (${anthropicKey.length} chars)` : 'MISSING');
});
