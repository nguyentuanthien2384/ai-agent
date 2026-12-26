```shell
npm install @langchain/mcp-adapters@2.0.3 langchain@1.6.14 @langchain/core@1.5.7 @langchain/langgraph@1.8.2
npm install @modelcontextprotocol/server@2.4.0 @modelcontextprotocol/client@2.4.0 @modelcontextprotocol/node@2.1.2 zod@^4
npm install --save-dev tsx typescript @types/node
```

```shell
curl -i -X POST http://localhost:3400/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -H 'MCP-Protocol-Version: 2026-07-28' \
  -H 'Mcp-Method: tools/list' \
  -H 'Mcp-Name: tools/list' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{"_meta": {
  "io.modelcontextprotocol/protocolVersion": "2026-07-28",
        "io.modelcontextprotocol/clientCapabilities": {}
  }}}'
```
