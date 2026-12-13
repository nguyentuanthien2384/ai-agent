import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

import { createServer } from "./server.js";
import { createMcpHandler } from "@modelcontextprotocol/server";

const handler = createMcpHandler(createServer);

const makeTransport = () => {
    const transport = new StreamableHTTPClientTransport(new URL('http://localhost:3000/mcp'), {
        fetch: async (url, init) => {
            const response = await handler.fetch(new Request(url, init));
            const data = await response.clone().json();
            console.log(data);

            return response;
        }
    });
    return transport;
}

const client = new Client({
    name: 'demo',
    version: '1.0.0'
}, {
    versionNegotiation: {
        mode: "auto"
    },
    capabilities: {
        elicitation: {
            form: {},
            url: {}
        }
    },
    inputRequired: {
        maxRounds: 1,
        autoFulfill: false
    }
})

client.setRequestHandler('elicitation/create', async () => ({ action: 'accept' }) as never);

await client.connect(makeTransport());

const result = await client.callTool({
    name: 'delete_order',
    arguments: {
        orderId: 'DH123'
    },
}, {
    allowInputRequired: true
});
console.log(result);

await client.close();

await handler.close();