const ENDPOINT = 'http://127.0.0.1:3000/mcp';
const PROTOCOL_VERSION = '2026-07-28';

let nextId = 1;

async function call(method, params = {}) {
  const id = nextId++;
  const body = {
    jsonrpc: '2.0',
    id,
    method,
    params: {
      ...params,
      _meta: {
        'io.modelcontextprotocol/protocolVersion': PROTOCOL_VERSION,
        'io.modelcontextprotocol/clientInfo': { name: 'client-gio-hang', version: '1.0.0' },
        'io.modelcontextprotocol/clientCapabilities': {}
      }
    }
  };

  const headers = {
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
    'MCP-Protocol-Version': PROTOCOL_VERSION,
    'Mcp-Method': method
  };
  const name = params.name ?? params.uri;
  if (name) headers['Mcp-Name'] = name;

  const res = await fetch(ENDPOINT, { method: 'POST', headers, body: JSON.stringify(body) });
  const json = await res.json();
  if (json.error) throw Object.assign(new Error(json.error.message), { code: json.error.code });
  return json.result;
}

const goi = (name, args = {}) => call('tools/call', { name, arguments: args });

// ---------------------------------------------------------------------------
console.log('- Một phiên mua hàng, 5 lần gọi tool, qua load balancer round-robin');
console.log('- Không sticky session. Mỗi lần gọi rơi vào instance khác nhau.\n');

console.log('1. Tạo giỏ');
const r1 = await goi('tao_gio_hang');
console.log('  ', r1.content[0].text.replace('\n   ', ' |'));

// Handle do SERVER cấp. Client/mô hình giữ nó và truyền lại mỗi lần.
const maGio = r1.structuredContent.ma_gio;
console.log('   handle nhận được:', maGio, '\n');

console.log('2. Thêm SP001');
const r2 = await goi('them_san_pham', { ma_gio: maGio, ma_sp: 'SP001' });
console.log('  ', r2.content[0].text.replace('\n   ', ' |'), '\n');

console.log('3. thêm SP002');
const r3 = await goi('them_san_pham', { ma_gio: maGio, ma_sp: 'SP002' });
console.log('  ', r3.content[0].text.replace('\n   ', ' |'), '\n');

console.log('4. xem giỏ');
const r4 = await goi('xem_gio_hang', { ma_gio: maGio });
console.log('  ', r4.content[0].text.split('\n').map((l) => '   ' + l).join('\n').trim(), '\n');

console.log('5. handle không tồn tại => lỗi nghiệp vụ, mô hình tự xử lý được');
const r5 = await goi('xem_gio_hang', { ma_gio: 'gio_khong_co_that' });
console.log('   isError =', r5.isError, '|', r5.content[0].text.replace('\n   ', ' |'));

console.log('\n=> Giỏ hàng vẫn đúng dù 5 request rơi vào 2 instance khác nhau.');
console.log('=> Trạng thái nằm ở kho dùng chung, tra bằng handle — không nằm trong session.');
