import { Router } from 'express';
import db from '../db/index.js';
import { requireAdminAuth } from '../middleware/auth.js';
import { healthCheck } from '../utils/llmClient.js';

const router = Router();
router.use(requireAdminAuth);

router.get('/', (req, res) => {
  const rows = db.prepare("SELECT id, name, provider, endpoint, model, priority, status, last_checked, last_latency_ms, created_at, updated_at, CASE WHEN api_key IS NOT NULL AND api_key != '' THEN 1 ELSE 0 END as has_api_key FROM llms ORDER BY priority ASC, id ASC").all();
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM llms WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'LLM not found' });
  row.api_key = row.api_key ? '••••••••' : '';
  res.json(row);
});

router.post('/', (req, res) => {
  const { name, provider, endpoint, api_key, model, priority } = req.body || {};
  if (!name || !endpoint || !model) {
    return res.status(400).json({ error: 'name, endpoint and model are required' });
  }
  let finalPriority = priority;
  if (finalPriority === undefined || finalPriority === null || finalPriority === '') {
    const max = db.prepare('SELECT MAX(priority) as m FROM llms').get().m;
    finalPriority = (max || 0) + 10;
  }
  const info = db.prepare(
    `INSERT INTO llms (name, provider, endpoint, api_key, model, priority, status)
     VALUES (?, ?, ?, ?, ?, ?, 'unknown')`
  ).run(name, provider || 'openai-compatible', endpoint, api_key || null, model, finalPriority);
  const row = db.prepare('SELECT * FROM llms WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(row);
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM llms WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'LLM not found' });

  const { name, provider, endpoint, api_key, model, priority } = req.body || {};
  db.prepare(
    `UPDATE llms SET name = ?, provider = ?, endpoint = ?,
       api_key = COALESCE(NULLIF(?, '__KEEP__'), api_key),
       model = ?, priority = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    name ?? existing.name,
    provider ?? existing.provider,
    endpoint ?? existing.endpoint,
    api_key === undefined ? '__KEEP__' : api_key,
    model ?? existing.model,
    priority ?? existing.priority,
    req.params.id
  );
  const row = db.prepare('SELECT * FROM llms WHERE id = ?').get(req.params.id);
  row.api_key = row.api_key ? '••••••••' : '';
  res.json(row);
});

router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM llms WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'LLM not found' });
  res.json({ success: true });
});

// Reorder priorities in bulk: [{id, priority}, ...]
router.post('/reorder', (req, res) => {
  const { order } = req.body || {};
  if (!Array.isArray(order)) return res.status(400).json({ error: 'order must be an array of {id, priority}' });
  const stmt = db.prepare("UPDATE llms SET priority = ?, updated_at = datetime('now') WHERE id = ?");
  for (const item of order) {
    stmt.run(item.priority, item.id);
  }
  const rows = db.prepare('SELECT id, name, priority FROM llms ORDER BY priority ASC, id ASC').all();
  res.json(rows);
});

router.post('/:id/health-check', async (req, res) => {
  const llm = db.prepare('SELECT * FROM llms WHERE id = ?').get(req.params.id);
  if (!llm) return res.status(404).json({ error: 'LLM not found' });

  const result = await healthCheck(llm);
  db.prepare(
    "UPDATE llms SET status = ?, last_checked = datetime('now'), last_latency_ms = ? WHERE id = ?"
  ).run(result.status, result.latency_ms ?? null, llm.id);

  const updated = db.prepare('SELECT id, name, status, last_checked, last_latency_ms FROM llms WHERE id = ?').get(llm.id);
  res.json({ ...updated, error: result.error || null });
});

router.post('/health-check-all', async (req, res) => {
  const llms = db.prepare('SELECT * FROM llms').all();
  const results = [];
  for (const llm of llms) {
    const result = await healthCheck(llm);
    db.prepare(
      "UPDATE llms SET status = ?, last_checked = datetime('now'), last_latency_ms = ? WHERE id = ?"
    ).run(result.status, result.latency_ms ?? null, llm.id);
    results.push({ id: llm.id, name: llm.name, status: result.status, latency_ms: result.latency_ms, error: result.error || null });
  }
  res.json(results);
});

export default router;
