import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

const transport = new StreamableHTTPClientTransport(new URL('http://127.0.0.1:3000/mcp'));

const client = new Client({
    name: 'demo',
    version: '1.0.0'
}, {
    versionNegotiation: {
        mode: "auto"
    }
})

try {
    await client.connect(transport);
} catch (error) {
    console.log(error);
    process.exit(1);
}

// console.log(`era`, client.getProtocolEra());

const { tools } = await client.listTools();
console.log(tools.map(val => val.name).join(', '));

const found = await client.callTool({
    name: 'lookup_order',
    arguments: {
        orderId: 'DH123'
    }
});
console.log(found.content);


await client.close();
