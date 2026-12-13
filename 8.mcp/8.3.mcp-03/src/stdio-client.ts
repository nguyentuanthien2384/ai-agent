import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const transport = new StdioClientTransport({
    command: 'npx',
    args: ['tsx', 'src/stdio.ts'],
    stderr: 'inherit'
});

const client = new Client({ name: 'stdio-demo', version: '1.0.0' }, {
    versionNegotiation: {
        mode: 'legacy'
    }
});

await client.connect(transport);
// console.log(`Era:`, client.getProtocolEra());

const { tools } = await client.listTools();

console.log(`Tools:`, tools.map(tool => tool.name).join(', '));

const found = await client.callTool({
    name: 'lookup_order', arguments: {
        orderId: 'DH123'
    }
});
console.log(found);

const missing = await client.callTool({
    name: 'lookup_order',
    arguments: {
        orderId: 'DH999'
    }
});
console.log(missing);

await client.close();