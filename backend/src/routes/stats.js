import { Router } from 'express';
import db from '../db/index.js';
import { requireAdminAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAdminAuth);

router.get('/', (req, res) => {
  const totalLlms = db.prepare('SELECT COUNT(*) c FROM llms').get().c;
  const onlineLlms = db.prepare("SELECT COUNT(*) c FROM llms WHERE status = 'online'").get().c;
  const offlineLlms = db.prepare("SELECT COUNT(*) c FROM llms WHERE status = 'offline'").get().c;
  const totalKeys = db.prepare('SELECT COUNT(*) c FROM api_keys WHERE active = 1').get().c;
  const totalLogs = db.prepare('SELECT COUNT(*) c FROM logs').get().c;
  const successLogs = db.prepare("SELECT COUNT(*) c FROM logs WHERE status = 'success'").get().c;
  const failedLogs = db.prepare("SELECT COUNT(*) c FROM logs WHERE status = 'failed'").get().c;
  const recentLogs = db.prepare('SELECT id, timestamp, llm_name, status, latency_ms, source FROM logs ORDER BY id DESC LIMIT 8').all();

  res.json({
    totalLlms, onlineLlms, offlineLlms, totalKeys,
    totalLogs, successLogs, failedLogs, recentLogs,
  });
});

export default router;
