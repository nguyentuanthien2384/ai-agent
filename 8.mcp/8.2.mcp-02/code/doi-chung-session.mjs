import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const PORT = Number(process.env.PORT ?? 3001);
const INSTANCE = process.env.INSTANCE ?? 'A';

const SESSIONS = new Map(); // sessionId => { items: [] }

const SAN_PHAM = {
  SP001: { ten: 'Khóa AI Agent', gia: 1990000 },
  SP002: { ten: 'Khóa Node.js', gia: 1490000 }
};

const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
const text = (t) => ({ content: [{ type: 'text', text: `${t}\n   ↳ instance ${INSTANCE}` }] });

createServer(async (req, res) => {
  let body = '';
  for await (const c of req) body += c;
  const msg = JSON.parse(body);
  const { id, method, params = {} } = msg;

  // Kiểu cũ: session nằm ở HEADER Mcp-Session-Id, do server cấp lúc initialize
  let sid = req.headers['mcp-session-id'];

  res.setHeader('content-type', 'application/json');

  if (method === 'initialize') {
    sid = randomUUID();
    SESSIONS.set(sid, { items: [] });
    console.error(`[${INSTANCE}] initialize => cấp session ${sid.slice(0, 8)}…`);
    res.setHeader('Mcp-Session-Id', sid);
    return res.end(
      JSON.stringify(ok(id, { protocolVersion: '2025-11-25', capabilities: { tools: {} } }))
    );
  }

  const phien = SESSIONS.get(sid);

  if (!phien) {
    console.error(`[${INSTANCE}] session ${String(sid).slice(0, 8)}… KHÔNG TỒN TẠI ở đây`);
    return res.end(
      JSON.stringify({
        jsonrpc: '2.0',
        id,
        error: { code: -32001, message: `Session không tồn tại trên instance ${INSTANCE}` }
      })
    );
  }

  if (method === 'tools/call') {
    const { name, arguments: args = {} } = params;

    if (name === 'them_san_pham') {
      phien.items.push(args.ma_sp);
      console.error(`[${INSTANCE}] them_san_pham => giỏ có ${phien.items.length} món`);
      return res.end(JSON.stringify(ok(id, text(`Đã thêm. Giỏ có ${phien.items.length} món.`))));
    }

    if (name === 'xem_gio_hang') {
      const tong = phien.items.reduce((s, m) => s + (SAN_PHAM[m]?.gia ?? 0), 0);
      console.error(`[${INSTANCE}] xem_gio_hang => ${phien.items.length} món`);
      return res.end(
        JSON.stringify(ok(id, text(`Giỏ có ${phien.items.length} món, tổng ${tong.toLocaleString('vi-VN')}đ`)))
      );
    }
  }

  res.end(JSON.stringify({ jsonrpc: '2.0', id, error: { code: -32601, message: method } }));
}).listen(PORT, '127.0.0.1', () => {
  console.error(`[${INSTANCE}] (kiểu CŨ, có session) http://127.0.0.1:${PORT}/mcp`);
});
