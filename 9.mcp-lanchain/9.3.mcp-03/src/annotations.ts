import { MCPAdapter } from "@langchain/mcp-adapters";
const adapter = new MCPAdapter({
    servers: {
        shop: { url: 'http://localhost:3400/mcp' }
    }
})

try {
    const tools = await adapter.listTools();
    for (const tool of tools) {
        // console.log(tool.name);
        // console.log(`metadata: ${JSON.stringify(tool.metadata)}`);
        console.log(tool);
    }
} finally {
    await adapter.close();
}