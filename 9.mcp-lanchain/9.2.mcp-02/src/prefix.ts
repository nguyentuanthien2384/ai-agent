import { MCPAdapter } from "@langchain/mcp-adapters";
const servers = {
    shop: { url: 'http://localhost:3400/mcp' }
};
const withPrefix = new MCPAdapter({ servers });

try {
    const tools = await withPrefix.listTools();
    console.log(`listTools: `, tools.map((tool) => tool.name).join(', '));
} finally {
    withPrefix.close();
}

const withoutPrefix = new MCPAdapter({ servers, prefixToolNameWithServerName: false });

try {
    const tools = await withoutPrefix.listTools();
    console.log(`listTools: `, tools.map((tool) => tool.name).join(', '));
} finally {
    withoutPrefix.close();
}

//Tên tool: 
// - ^[a-zA-Z0-9_-]+$
// - Độ dài tối đa là 64 ký tự với OpenAI, 128 ký tự với Anthropic
// crm. Tránh crm.production.v2