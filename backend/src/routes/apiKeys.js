import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db/index.js';
import { requireAdminAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAdminAuth);

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT id, name, key, active, created_at, last_used_at FROM api_keys ORDER BY created_at DESC').all();
  res.json(rows);
});

router.post('/', (req, res) => {
  const { name } = req.body || {};
  const key = 'sk-router-' + nanoid(32);
  const info = db.prepare('INSERT INTO api_keys (name, key) VALUES (?, ?)').run(name || 'unnamed key', key);
  const row = db.prepare('SELECT * FROM api_keys WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(row);
});

router.put('/:id/toggle', (req, res) => {
  const row = db.prepare('SELECT * FROM api_keys WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'API key not found' });
  db.prepare('UPDATE api_keys SET active = ? WHERE id = ?').run(row.active ? 0 : 1, row.id);
  const updated = db.prepare('SELECT * FROM api_keys WHERE id = ?').get(row.id);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM api_keys WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'API key not found' });
  res.json({ success: true });
});

export default router;
