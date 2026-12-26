import { MCPAdapter } from "@langchain/mcp-adapters";
const adapter = new MCPAdapter({
    servers: {
        shop: { url: 'http://localhost:3400/mcp' },
        notes: {
            command: 'npx',
            args: ['tsx', 'src/notes-stdio.ts']
        }
    }
});

try {
    const toolSets = await adapter.listToolsets();
    for (const [serverName, tools] of Object.entries(toolSets)) {
        console.log(`${serverName}: ${tools.map(tool => tool.name).join(', ')}`);
    }
} finally {
    await adapter.close();
}