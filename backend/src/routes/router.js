import { Router } from 'express';
import { requireApiKey } from '../middleware/auth.js';
import { routeChat } from '../utils/routeChat.js';

const router = Router();

// POST /api/v1/chat  { messages: [{role, content}] }  or { message: "text" }
router.post('/chat', requireApiKey, async (req, res) => {
  const { messages, message, llm_id } = req.body || {};
  const finalMessages = messages || (message ? [{ role: 'user', content: message }] : null);

  if (!finalMessages || !Array.isArray(finalMessages) || finalMessages.length === 0) {
    return res.status(400).json({ error: 'Provide either "messages" (array) or "message" (string)' });
  }

  const result = await routeChat({
    messages: finalMessages,
    llmId: llm_id,
    source: 'api',
    apiKeyName: req.apiKey.name,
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
