```shell
# 1 — discover
curl -s -X POST http://127.0.0.1:3000/mcp \
  -H 'content-type: application/json' \
  -H 'MCP-Protocol-Version: 2026-07-28' \
  -H 'Mcp-Method: server/discover' \
  -d '{"jsonrpc":"2.0","id":1,"method":"server/discover","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28"}}}' | jq

# 2 — tools/list
curl -s -X POST http://127.0.0.1:3000/mcp \
  -H 'content-type: application/json' \
  -H 'MCP-Protocol-Version: 2026-07-28' \
  -H 'Mcp-Method: tools/list' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28"}}}' | jq

# 3 — tools/call
curl -s -X POST http://127.0.0.1:3000/mcp \
  -H 'content-type: application/json' \
  -H 'MCP-Protocol-Version: 2026-07-28' \
  -H 'Mcp-Method: tools/call' \
  -H 'Mcp-Name: tra_cuu_don_hang' \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"tra_cuu_don_hang","arguments":{"ma_don":"DH123"},"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28"}}}' | jq

# 4 — bỏ Mcp-Method
curl -s -X POST http://127.0.0.1:3000/mcp \
  -H 'content-type: application/json' \
  -H 'MCP-Protocol-Version: 2026-07-28' \
  -d '{"jsonrpc":"2.0","id":4,"method":"server/discover","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28"}}}' | jq

# 5 — Mcp-Name sai
curl -s -X POST http://127.0.0.1:3000/mcp \
  -H 'content-type: application/json' \
  -H 'MCP-Protocol-Version: 2026-07-28' \
  -H 'Mcp-Method: tools/call' \
  -H 'Mcp-Name: sai_ten' \
  -d '{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"tra_cuu_don_hang","arguments":{"ma_don":"DH123"},"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28"}}}' | jq
```
