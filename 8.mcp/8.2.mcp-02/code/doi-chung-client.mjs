const ENDPOINT = 'http://127.0.0.1:3000/mcp';

let nextId = 1;
let sessionId = null;

async function call(method, params = {}) {
  const id = nextId++;
  const headers = { 'content-type': 'application/json', 'Mcp-Method': method };
  if (sessionId) headers['Mcp-Session-Id'] = sessionId; // kiểu cũ: session ở header

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers,
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params })
  });

  const sid = res.headers.get('mcp-session-id');
  if (sid) sessionId = sid;

  return await res.json();
}

console.log('- CÙNG kịch bản, nhưng server giữ giỏ trong SESSION (kiểu spec 2025)');
console.log('- Vẫn qua load balancer round-robin, không sticky.\n');

console.log('1. initialize');
await call('initialize');
console.log('   nhận session:', sessionId.slice(0, 13) + '…\n');

for (const [i, sp] of ['SP001', 'SP002'].entries()) {
  console.log(`${['2', '3'][i]} thêm ${sp}`);
  const r = await call('tools/call', { name: 'them_san_pham', arguments: { ma_sp: sp } });
  if (r.error) console.log('LỖI:', r.error.message, '\n');
  else console.log('  ', r.result.content[0].text.replace('\n   ', ' | '), '\n');
}

console.log('4. xem giỏ');
const r = await call('tools/call', { name: 'xem_gio_hang', arguments: {} });
if (r.error) console.log('LỖI:', r.error.message);
else console.log('  ', r.result.content[0].text.replace('\n   ', ' | '));

console.log('\n=> Session do MỘT instance cấp. Instance kia không biết nó.');
console.log('=> Muốn chạy được: phải sticky session, hoặc chia sẻ state giữa các node.');
