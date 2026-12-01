// AI providers for Immerse Agent, all through their official APIs with the user's own key.
// Keys stay in chrome.storage.local (this device only, never synced).

async function apiFetch(url, init) {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error?.message || body.message || `${res.status} ${res.statusText}`);
  return body;
}

// OpenAI and DeepSeek share the same chat-completions format.
const openAiCompatible = base => ({
  async models(key) {
    const { data = [] } = await apiFetch(`${base}/models`, { headers: { Authorization: `Bearer ${key}` } });
    return data.map(m => m.id).sort();
  },
  async complete(key, model, system, user) {
    const body = await apiFetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        response_format: { type: 'json_object' },
      }),
    });
    return body.choices?.[0]?.message?.content || '';
  },
});

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';

const PROVIDERS = {
  gemini: {
    label: 'Gemini',
    keyUrl: 'https://aistudio.google.com/apikey',
    defaultModel: 'gemini-2.5-flash',
    note: 'Free tier with daily limits. Flash models are the fastest.',
    async models(key) {
      const { models = [] } = await apiFetch(`${GEMINI}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } });
      return models.filter(m => m.supportedGenerationMethods?.includes('generateContent')).map(m => m.name.replace(/^models\//, '')).sort();
    },
    async complete(key, model, system, user) {
      const body = await apiFetch(`${GEMINI}/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
      });
      return body.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    },
  },
  openai: {
    label: 'ChatGPT (OpenAI API)',
    keyUrl: 'https://platform.openai.com/api-keys',
    defaultModel: 'gpt-4o-mini',
    note: 'Paid per use. A ChatGPT Plus subscription does not include API access.',
    ...openAiCompatible('https://api.openai.com/v1'),
  },
  deepseek: {
    label: 'DeepSeek',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    defaultModel: 'deepseek-chat',
    note: 'Pay as you go, very low cost.',
    ...openAiCompatible('https://api.deepseek.com'),
  },
};
