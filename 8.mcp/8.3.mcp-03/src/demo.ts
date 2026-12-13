import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

import { createServer } from "./server.js";
import { createMcpHandler } from "@modelcontextprotocol/server";

const handler = createMcpHandler(createServer, {
    legacy: 'reject'
});

const transport = new StreamableHTTPClientTransport(new URL('http://localhost:3000/mcp'), {
    fetch: (url, init) => {
        // console.log(`Client gửi lên: `, {
        //     headers: init?.headers,
        //     body: init?.body ? JSON.parse(init.body as string) : null,
        // })
        return handler.fetch(new Request(url, init));
    }
});

const client = new Client({
    name: 'demo',
    version: '1.0.0'
}, {
    versionNegotiation: {
        mode: "auto"
    }
})

await client.connect(transport);

console.log(`era`, client.getProtocolEra());

// console.log('Tool list');

// const { tools } = await client.listTools();
// console.log(tools);

// console.log(tools);

// console.log('Lookup order');

// const found = await client.callTool({
//     name: 'lookup_order',
//     arguments: {
//         orderId: 'DH123'
//     }
// });
// console.log(found);

// const missing = await client.callTool({
//     name: 'lookup_order',
//     arguments: {
//         orderId: 'DH999'
//     }
// });
// console.log(missing);

// const loose = await client.callTool({
//     name: 'lookup_order',
//     arguments: {
//         orderId: 'abc'
//     }
// });
// console.log(loose); 

// console.log('Count order');

// const result = await client.callTool({
//     name: 'count_orders',
//     // arguments: {
//     //     status: 'in_transit'
//     // }
// });
// console.log(result);

//Cancel order
// const result1 = await client.callTool({
//     name: 'cancel_order',
//     arguments: {
//         orderId: 'DH456'
//     }
// });
// console.log(result1);

// const result2 = await client.callTool({
//     name: 'cancel_order',
//     arguments: {
//         orderId: 'DH999'
//     }
// });
// console.log(result2);

// const result3 = await client.callTool({
//     name: 'cancel_order',
//     arguments: {
//         orderId: 'DH999'
//     }
// });
// console.log(result3);

// const resource = await client.readResource({ uri: 'order://DH123' });
// console.log(resource);

// try {
//     const resource = await client.readResource({ uri: 'order://123' });
//     console.log(resource);
// } catch (error) {
//     console.log(error);
// }

// const { prompts } = await client.listPrompts();
// console.log(prompts);

// const prompt = await client.getPrompt({
//     name: 'explain_order_status',
//     arguments: {
//         orderId: 'DH123',
//         tone: 'friendly'
//     }
// });
// console.log(prompt.messages[0]);

await client.close();
await handler.close();

/*
Xử lý lỗi trong Tool và Resource

1. Tool
- Kênh lỗi: isError: true
- Mô hình thấy được
- Mô hình sẽ đọc

2. Resource / Prompt
- Kênh lỗi: ProtocolError
- Mô hình không thấy
- Mã nguồn của Host sẽ đọc
*/