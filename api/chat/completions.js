/* Proxy da IA do Lumora.
   A credencial nunca chega ao navegador: esta funcao se autentica no Vercel AI
   Gateway com o token OIDC que a Vercel injeta em cada request. O modelo e os
   limites sao fixos aqui no servidor de proposito — o cliente e uma pagina
   publica, entao nao pode escolher modelo caro nem pedir saida ilimitada. */
const MODEL = 'nvidia/nemotron-3.5-lightning-free';
const MAX_TOKENS = 20000;   // ~94 tok/s contra 300s de funcao da ~28k; 20k deixa folga
const MAX_CHARS = 200000;   // teto de entrada, ~50k tokens
const ROLES = new Set(['system', 'user', 'assistant']);
const err = message => ({ error: { message } });

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json(err('Use POST.'));

  // Impede outro site de usar este endpoint como IA gratis. Origin ausente
  // (curl, app nativo) passa: o alvo aqui e pagina de terceiro, nao script.
  const origin = req.headers.origin;
  if (origin) {
    let h = null;
    try { h = new URL(origin).host; } catch (e) { h = null; }
    if (h !== req.headers.host) return res.status(403).json(err('Origem nao permitida.'));
  }

  const token = req.headers['x-vercel-oidc-token'];
  if (!token) return res.status(503).json(err('OIDC indisponivel nesta implantacao.'));

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  const messages = body && body.messages;
  if (!Array.isArray(messages) || !messages.length) return res.status(400).json(err('messages ausente.'));
  if (!messages.every(m => m && ROLES.has(m.role) && typeof m.content === 'string'))
    return res.status(400).json(err('Formato de messages invalido.'));
  if (JSON.stringify(messages).length > MAX_CHARS) return res.status(413).json(err('Conteudo grande demais.'));

  const want = Number(body.max_tokens);
  try {
    const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.6,
        max_tokens: Math.min(MAX_TOKENS, Number.isFinite(want) && want > 0 ? want : 4096)
      })
    });
    const text = await r.text();
    res.status(r.status);
    res.setHeader('Content-Type', 'application/json');
    return res.send(text);
  } catch (e) {
    return res.status(502).json(err('Falha ao falar com o gateway: ' + e.message));
  }
};
