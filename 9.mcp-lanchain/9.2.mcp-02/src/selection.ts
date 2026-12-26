import { MCPAdapter } from "@langchain/mcp-adapters";
const adapter = new MCPAdapter({
    servers: {
        shop: { url: 'http://localhost:3400/mcp' },
        notes: {
            command: 'npx', args: ['tsx', 'src/notes-stdio.ts']
        }
    }
});

try {
    const all = await adapter.listTools();
    console.log(`listTools: `, all.map((tool) => tool.name).join(', '));

    const onlyNotes = await adapter.listTools('notes');
    console.log(`onlyNotes: `, onlyNotes.map((tool) => tool.name).join(', '));

    const grouped = await adapter.listToolsets();
    console.log(`listToolsets`, grouped);


} finally {
    await adapter.close();
}