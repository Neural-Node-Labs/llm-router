// Talks to any OpenAI-compatible /chat/completions endpoint.
// Works with OpenAI, Azure OpenAI (compatible mode), OpenRouter, Groq, local
// Ollama/LM Studio servers, etc. as long as they speak the same shape.

const TIMEOUT_MS = 15000;

function withTimeout(promise, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { promise: promise(controller.signal), cancel: () => clearTimeout(timer) };
}

function normalizeEndpoint(endpoint) {
  let url = endpoint.trim();
  if (!/\/chat\/completions\/?$/.test(url)) {
    url = url.replace(/\/+$/, '') + '/chat/completions';
  }
  return url;
}

export async function callLlm(llm, messages) {
  const url = normalizeEndpoint(llm.endpoint);
  const started = Date.now();

  const { promise, cancel } = withTimeout((signal) => fetch(url, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      ...(llm.api_key ? { Authorization: `Bearer ${llm.api_key}` } : {}),
    },
    body: JSON.stringify({
      model: llm.model,
      messages,
    }),
  }), TIMEOUT_MS);

  try {
    const res = await promise;
    cancel();
    const latency_ms = Date.now() - started;
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = { raw: text }; }

    if (!res.ok) {
      return { ok: false, status: res.status, latency_ms, data: json, error: `HTTP ${res.status}` };
    }
    const reply = json?.choices?.[0]?.message?.content ?? json?.output_text ?? null;
    return { ok: true, status: res.status, latency_ms, data: json, reply };
  } catch (err) {
    cancel();
    const latency_ms = Date.now() - started;
    return { ok: false, status: 0, latency_ms, error: err.name === 'AbortError' ? 'Timeout' : err.message };
  }
}

export async function healthCheck(llm) {
  const result = await callLlm(llm, [{ role: 'user', content: 'ping' }]);
  return {
    status: result.ok ? 'online' : 'offline',
    latency_ms: result.latency_ms,
    error: result.ok ? null : result.error,
  };
}
