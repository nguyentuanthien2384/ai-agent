import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

import { createServer } from "./server.js";
import { createMcpHandler } from "@modelcontextprotocol/server";

const handler = createMcpHandler(createServer, {
    legacy: 'reject'
});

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

const makeClient = (answers: Record<string, { action: string; content?: unknown }>) => {
    const client = new Client({
        name: 'demo',
        version: '1.0.0'
    }, {
        versionNegotiation: {
            mode: "auto"
        },
        capabilities: {
            elicitation: { form: {} }
        }
    })

    let asked = 0;
    client.setRequestHandler('elicitation/create', async (request) => {
        asked++;
        const message = (request.params as { message?: string }).message ?? '';
        console.log(`[Client] question ${asked}: ${message}`);

        const key = Object.keys(answers).find(val => message.toLowerCase().includes(val));
        const answer = key ? answers[key] : { action: 'decline' };
        console.log(`[client] answered ${answer?.action} - Content: ${answer?.content + ' ' + JSON.stringify(answer?.content)}`);
        return answer as never;
    });

    return client;
}

// const client = makeClient({
//     delete: {
//         action: 'accept',
//         content: {
//             confirm: true
//         }
//     }
// })

// await client.connect(makeTransport());

// const result = await client.callTool({
//     name: 'delete_order',
//     arguments: {
//         orderId: 'DH123'
//     }
// });

// console.log(result.content);


// client.close();

// const client = makeClient({
//     delete: { action: 'decline' },
// })

// await client.connect(makeTransport());
// const result = await client.callTool({
//     name: 'delete_order',
//     arguments: {
//         orderId: 'DH123'
//     }
// });
// console.log(result);

// await client.close();


// const client = makeClient({
//     name: { action: 'accept', content: { name: 'analytics' } },
//     region: { action: 'accept', content: { region: 'us-east-1' } }
// });

// await client.connect(makeTransport());

// const result = await client.callTool({
//     name: 'provision_database', arguments: {}
// });

// console.log(result);

// await client.close();

const client = makeClient({
    archive: { action: 'accept', content: { confirm: true } },
    reason: { action: 'accept', content: { reason: 'duplicate entry' } }
});

await client.connect(makeTransport());

try {
    const result = await client.callTool({
        name: 'archive_order',
        arguments: {
            orderId: 'DH456'
        },
        // requestState: "abc"
    } as never);

    console.log(result);
} catch (error) {
    const { code, message } = error as { code: number; message: string };
    console.log(code, message);
}

await client.close();

await handler.close();