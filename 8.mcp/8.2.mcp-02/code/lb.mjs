import { createServer, request } from 'node:http';

const PORT = 3000;
const BACKENDS = [3001, 3002];

let i = 0;

createServer(async (req, res) => {
  const port = BACKENDS[i++ % BACKENDS.length]; // round-robin

  let body = '';
  for await (const c of req) body += c;

  // Gateway route được nhờ HEADER, không cần parse body JSON
  const method = req.headers['mcp-method'] ?? '?';
  const name = req.headers['mcp-name'] ?? '';
  console.error(`[LB] ${method}${name ? ':' + name : ''}  →  instance cổng ${port}`);

  const up = request(
    { host: '127.0.0.1', port, path: req.url, method: req.method, headers: req.headers },
    (upRes) => {
      res.writeHead(upRes.statusCode, upRes.headers);
      upRes.pipe(res);
    }
  );

  up.on('error', (e) => {
    res.writeHead(502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32603, message: e.message } }));
  });

  up.end(body);
}).listen(PORT, '127.0.0.1', () => {
  console.error(`[LB] http://127.0.0.1:${PORT}/mcp  →  round-robin ${BACKENDS.join(', ')}`);
  console.error('[LB] KHÔNG sticky session. KHÔNG chia sẻ state.');
});
