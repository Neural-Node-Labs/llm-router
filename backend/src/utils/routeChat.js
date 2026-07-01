import db from '../db/index.js';
import { callLlm } from './llmClient.js';

// Tries LLMs in priority order (lowest priority number = tried first).
// If a specific llmId is requested, only that one is tried (no fallback).
// Every attempt is logged.
export async function routeChat({ messages, llmId, source = 'api', apiKeyName = null }) {
  let candidates;
  if (llmId) {
    const one = db.prepare('SELECT * FROM llms WHERE id = ?').get(llmId);
    candidates = one ? [one] : [];
  } else {
    candidates = db.prepare('SELECT * FROM llms ORDER BY priority ASC, id ASC').all();
  }

  if (candidates.length === 0) {
    return { ok: false, error: 'No LLM connections are configured', attempts: [] };
  }

  const attempts = [];

  for (const llm of candidates) {
    const result = await callLlm(llm, messages);
    attempts.push({ id: llm.id, name: llm.name, ok: result.ok });

    db.prepare(
      `INSERT INTO logs (source, llm_id, llm_name, request_payload, response_payload, status, latency_ms, error, api_key_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      source,
      llm.id,
      llm.name,
      JSON.stringify(messages),
      JSON.stringify(result.data ?? null),
      result.ok ? 'success' : 'failed',
      result.latency_ms ?? null,
      result.error ?? null,
      apiKeyName
    );

    // keep status roughly fresh based on live traffic too
    db.prepare("UPDATE llms SET status = ?, last_checked = datetime('now'), last_latency_ms = ? WHERE id = ?")
      .run(result.ok ? 'online' : 'offline', result.latency_ms ?? null, llm.id);

    if (result.ok) {
      return { ok: true, llm: { id: llm.id, name: llm.name }, reply: result.reply, raw: result.data, attempts };
    }
  }

  return { ok: false, error: 'All configured LLM connections failed', attempts };
}
