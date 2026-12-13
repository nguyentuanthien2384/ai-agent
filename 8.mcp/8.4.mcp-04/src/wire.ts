import { createMcpHandler } from "@modelcontextprotocol/server";
import { createServer } from "./server.js";

const handler = createMcpHandler(createServer);

const PROTOCOL_VERSION = '2026-07-28';

const meta = {
    'io.modelcontextprotocol/protocolVersion': PROTOCOL_VERSION,
    'io.modelcontextprotocol/clientInfo': {
        name: 'demo',
        version: '1.0.0'
    },
    'io.modelcontextprotocol/clientCapabilities': {
        elicitation: {
            form: {}
        }
    }
}

const post = async (id: number, params: Record<string, unknown>) => {
    const body = {
        jsonrpc: '2.0',
        id,
        method: 'tools/call',
        params: { ...params, _meta: meta }
    }

    const response = await handler.fetch(
        new Request('http://localhost:3000', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                accept: 'application/json, text/event-stream',
                'Mcp-Protocol-Version': PROTOCOL_VERSION,
                'Mcp-method': 'tools/call',
                'Mcp-name': String(params.name)
            },
            body: JSON.stringify(body)
        }),

    )

    return (await response.json()) as {
        results?: Record<string, unknown>;
        errors: unknown
    }
}

console.log('1');
const first = await post(1, {
    name: 'archive_order',
    arguments: {
        orderId: 'DH123'
    }
})
const result = first.results as {
    resultType: string;
    inputRequests?: Record<string, unknown>;
    requestState?: string;
}
console.log(JSON.stringify(first, null, 2));

console.log('2');
const second = await post(2, {
    name: 'archive_order',
    arguments: {
        orderId: 'DH123'
    },
    inputResponses: {
        confirm: {
            action: 'accept',
            content: {
                confirm: true
            }
        }
    },
    ...(result?.requestState && {
        requestState: result.requestState
    })
})
console.log(JSON.stringify(second, null, 2));
