import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import './db/index.js'; // ensures DB + tables + seed data exist
import authRoutes from './routes/auth.js';
import llmRoutes from './routes/llms.js';
import apiKeyRoutes from './routes/apiKeys.js';
import logRoutes from './routes/logs.js';
import chatRoutes from './routes/chat.js';
import statsRoutes from './routes/stats.js';
import publicRouterRoutes from './routes/router.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// --- Admin dashboard API (protected by JWT from /api/admin/login) ---
// authRoutes exposes: POST /login, GET /me, POST /change-password
app.use('/api/admin', authRoutes);
app.use('/api/admin/llms', llmRoutes);
app.use('/api/admin/api-keys', apiKeyRoutes);
app.use('/api/admin/logs', logRoutes);
app.use('/api/admin/chat', chatRoutes);
app.use('/api/admin/stats', statsRoutes);

// --- Public router API (protected by generated API key) ---
app.use('/api/v1', publicRouterRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`LLM Router backend listening on http://localhost:${PORT}`);
});
