import { Router } from 'express';
import db from '../db/index.js';
import { requireAdminAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAdminAuth);

router.get('/', (req, res) => {
  const { q, status, llm_id, limit = 100, offset = 0 } = req.query;
  let sql = 'SELECT * FROM logs WHERE 1=1';
  const params = [];

  if (q) {
    sql += ' AND (request_payload LIKE ? OR response_payload LIKE ? OR llm_name LIKE ?)';
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  if (llm_id) {
    sql += ' AND llm_id = ?';
    params.push(llm_id);
  }
  sql += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  const rows = db.prepare(sql).all(...params);
  const total = db.prepare('SELECT COUNT(*) as c FROM logs').get().c;
  res.json({ rows, total });
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM logs WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Log not found' });
  res.json(row);
});

export default router;
