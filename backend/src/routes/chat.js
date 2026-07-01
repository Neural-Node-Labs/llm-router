import { Router } from 'express';
import { requireAdminAuth } from '../middleware/auth.js';
import { routeChat } from '../utils/routeChat.js';

const router = Router();
router.use(requireAdminAuth);

// POST /api/admin/chat  { messages, llm_id? }
// llm_id omitted / "auto" -> uses priority + fallback workflow
router.post('/', async (req, res) => {
  const { messages, llm_id } = req.body || {};
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: '"messages" array is required' });
  }

  const result = await routeChat({
    messages,
    llmId: llm_id && llm_id !== 'auto' ? llm_id : null,
    source: 'dashboard',
    apiKeyName: `admin:${req.admin.username}`,
  });

  if (!result.ok) {
    return res.status(502).json({ error: result.error, attempts: result.attempts });
  }

  res.json({
    reply: result.reply,
    used_connection: result.llm,
    attempts: result.attempts,
  });
});

export default router;
