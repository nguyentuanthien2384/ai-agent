import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const PROTOCOL_VERSION = '2026-07-28';
const PORT = Number(process.env.PORT ?? 3001);
const INSTANCE = process.env.INSTANCE ?? 'A';

const STORE = '/tmp/mcp-gio-hang.json'; //mysql, posgresql, redis,...

const docKho = () => (existsSync(STORE) ? JSON.parse(readFileSync(STORE, 'utf8')) : {});
const ghiKho = (d) => writeFileSync(STORE, JSON.stringify(d, null, 2));

const HAN_DUNG_MS = 24 * 60 * 60 * 1000; // 24 giờ

const SAN_PHAM = {
  SP001: { ten: 'Khóa AI Agent', gia: 1990000 },
  SP002: { ten: 'Khóa Node.js', gia: 1490000 },
  SP003: { ten: 'Combo 2 khóa', gia: 2990000 }
};

const TOOLS = [
  {
    name: 'tao_gio_hang',
    title: 'Tạo giỏ hàng',
    description:
      'Tạo một giỏ hàng mới và trả về mã giỏ. ' +
      'Dùng khi người dùng muốn bắt đầu mua hàng và chưa có mã giỏ. ' +
      'Phải gọi tool này trước khi thêm sản phẩm. ' +
      'Giỏ hàng hết hạn sau 24 giờ không hoạt động.',
    inputSchema: { type: 'object', additionalProperties: false }
  },
  {
    name: 'them_san_pham',
    title: 'Thêm sản phẩm vào giỏ',
    description:
      'Thêm một sản phẩm vào giỏ hàng đã có. ' +
      'Dùng khi người dùng muốn mua thêm một món. ' +
      'Cần mã giỏ lấy từ tao_gio_hang và mã sản phẩm. ' +
      'Không dùng để tạo giỏ mới.',
    inputSchema: {
      type: 'object',
      properties: {
        ma_gio: { type: 'string', description: 'Mã giỏ hàng, ví dụ gio_xxxx' },
        ma_sp: { type: 'string', description: 'Mã sản phẩm: SP001, SP002, SP003' }
      },
      required: ['ma_gio', 'ma_sp']
    }
  },
  {
    name: 'xem_gio_hang',
    title: 'Xem giỏ hàng',
    description:
      'Xem nội dung và tổng tiền của một giỏ hàng. ' +
      'Dùng khi người dùng hỏi đang có gì trong giỏ, hết bao nhiêu tiền. ' +
      'Cần mã giỏ. Không làm thay đổi giỏ.',
    inputSchema: {
      type: 'object',
      properties: { ma_gio: { type: 'string', description: 'Mã giỏ hàng' } },
      required: ['ma_gio']
    }
  }
];

const ok = (id, result) => ({ jsonrpc: '2.0', id, result: { resultType: 'complete', ...result } });
const err = (id, code, message, data) => ({
  jsonrpc: '2.0',
  id,
  error: data === undefined ? { code, message } : { code, message, data }
});

// Mỗi kết quả tool đều ghi rõ instance nào xử lý — để thấy request nhảy instance
const text = (t, isError = false) => ({
  content: [{ type: 'text', text: `${t}\n   xử lý bởi instance ${INSTANCE}` }],
  isError
});

function goiTool(id, name, args, headers) {
  if (headers['mcp-name'] !== name) {
    return err(id, -32020, `Header mismatch: Mcp-Name='${headers['mcp-name']}' ≠ '${name}'`);
  }

  const kho = docKho();

  if (name === 'tao_gio_hang') {
    const maGio = 'gio_' + randomUUID();
    kho[maGio] = { items: [], taoLuc: Date.now(), chamLuc: Date.now() };
    ghiKho(kho);
    return ok(id, {
      ...text(`Đã tạo giỏ hàng ${maGio}. Giỏ hết hạn sau 24 giờ không hoạt động.`),
      structuredContent: { ma_gio: maGio }
    });
  }

  if (name === 'them_san_pham' || name === 'xem_gio_hang') {
    const gio = kho[args.ma_gio];

    // Handle không tồn tại / hết hạn => LỖI NGHIỆP VỤ để mô hình tự tạo giỏ mới
    if (!gio) {
      return ok(id, text(`Không tìm thấy giỏ ${args.ma_gio}. Hãy tạo giỏ mới.`, true));
    }
    if (Date.now() - gio.chamLuc > HAN_DUNG_MS) {
      delete kho[args.ma_gio];
      ghiKho(kho);
      return ok(id, text(`Giỏ ${args.ma_gio} đã hết hạn. Hãy tạo giỏ mới.`, true));
    }

    if (name === 'xem_gio_hang') {
      if (!gio.items.length) return ok(id, text(`Giỏ ${args.ma_gio} đang trống.`));
      const tong = gio.items.reduce((s, m) => s + SAN_PHAM[m].gia, 0);
      const ds = gio.items.map((m) => `  - ${SAN_PHAM[m].ten}: ${SAN_PHAM[m].gia.toLocaleString('vi-VN')}đ`);
      return ok(id, {
        ...text(`Giỏ ${args.ma_gio}:\n${ds.join('\n')}\nTổng: ${tong.toLocaleString('vi-VN')}đ`),
        structuredContent: { ma_gio: args.ma_gio, so_mon: gio.items.length, tong_tien: tong }
      });
    }

    const sp = SAN_PHAM[args.ma_sp];
    if (!sp) {
      return ok(id, text(`Không có sản phẩm ${args.ma_sp}. Có: SP001, SP002, SP003.`, true));
    }
    gio.items.push(args.ma_sp);
    gio.chamLuc = Date.now();
    ghiKho(kho);
    return ok(id, text(`Đã thêm "${sp.ten}" vào giỏ ${args.ma_gio}. Giỏ có ${gio.items.length} món.`));
  }

  return err(id, -32602, `Không có tool '${name}'`);
}

function handle(msg, headers) {
  const { id, method, params = {} } = msg;
  const meta = params._meta ?? {};

  const hv = headers['mcp-protocol-version'];
  if (!hv) return err(id, -32020, 'Thiếu header MCP-Protocol-Version');
  if (hv !== meta['io.modelcontextprotocol/protocolVersion'])
    return err(id, -32020, 'Header mismatch: MCP-Protocol-Version ≠ body _meta');
  if (headers['mcp-method'] !== method)
    return err(id, -32020, 'Header mismatch: Mcp-Method ≠ body method');
  if (hv !== PROTOCOL_VERSION)
    return err(id, -32022, 'Unsupported protocol version', {
      supported: [PROTOCOL_VERSION],
      requested: hv
    });

  switch (method) {
    case 'server/discover':
      return ok(id, {
        supportedVersions: [PROTOCOL_VERSION],
        capabilities: { tools: {} },
        ttlMs: 3_600_000,
        cacheScope: 'public',
        _meta: {
          'io.modelcontextprotocol/serverInfo': { name: `gio-hang-${INSTANCE}`, version: '1.0.0' }
        }
      });

    case 'tools/list':
      // cacheScope public: danh sách tool giống nhau với mọi người dùng
      return ok(id, { tools: TOOLS, ttlMs: 300_000, cacheScope: 'public' });

    case 'tools/call':
      return goiTool(id, params.name, params.arguments ?? {}, headers);

    default:
      return err(id, -32601, `Method not found: ${method}`);
  }
}

createServer(async (req, res) => {
  if (req.method !== 'POST' || !req.url.startsWith('/mcp')) return res.writeHead(404).end();

  let body = '';
  for await (const c of req) body += c;

  let msg;
  try {
    msg = JSON.parse(body);
  } catch {
    res.writeHead(400, { 'content-type': 'application/json' });
    return res.end(JSON.stringify(err(null, -32700, 'Parse error')));
  }

  if (msg.id === undefined) return res.writeHead(202).end();

  const out = handle(msg, req.headers);
  let status = 200;
  if (out.error) {
    if (out.error.code === -32601) status = 404;
    else if (out.error.code === -32020 || out.error.code === -32022) status = 400;
  }

  console.error(`[${INSTANCE}] ${msg.method}${msg.params?.name ? ':' + msg.params.name : ''} → ${status}`);
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(out));
}).listen(PORT, '127.0.0.1', () => {
  console.error(`[${INSTANCE}] http://127.0.0.1:${PORT}/mcp`);
});
