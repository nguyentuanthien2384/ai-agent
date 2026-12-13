import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

import { createMcpHandler } from "@modelcontextprotocol/server";

import { createSafeServer, createUnsafeServer, createVoucherServer } from "./handles.js";

type Handler = ReturnType<typeof createMcpHandler>;

const connectAs = async (handler: Handler, principal: string, awnser = true) => {
    const transport = new StreamableHTTPClientTransport(new URL(`http://shop.local/mcp`), {
        fetch: (url, init) => {
            return handler.fetch(new Request(url, init), {
                authInfo: { token: 'stub', clientId: principal, scopes: ['mcp'], expiresAt: 2_000_000_000 }
            })
        }
    })

    const client = new Client({
        name: principal,
        version: '1.0.0'
    }, {
        capabilities: {
            elicitation: { form: {} }
        },
        versionNegotiation: {
            mode: 'auto'
        }
    });

    client.setRequestHandler(`elicitation/create`, async () => {
        return {
            action: 'accept',
            content: {
                confirm: awnser
            }
        }
    });

    await client.connect(transport);
    return client;
}

const handler1 = createMcpHandler(createUnsafeServer);
const handler2 = createMcpHandler(createSafeServer);

// console.log('Case 1');

// {
//     const alice = await connectAs(handler1, 'alice');
//     const created = await alice.callTool({
//         name: 'create_cart',
//         arguments: {}
//     });
//     const cartId = (created.structuredContent as { cartId: string }).cartId;

//     console.log(cartId);

//     const mallory = await connectAs(handler1, 'mallory');
//     const stolen = await mallory.callTool({
//         name: 'view_cart',
//         arguments: { cartId }
//     });

//     console.log(stolen.content);

//     await alice.close();
//     await mallory.close();
// }

// {
//     const alice = await connectAs(handler2, 'alice');
//     const created = await alice.callTool({
//         name: 'create_cart',
//         arguments: {}
//     });
//     const cartId = (created.structuredContent as { cartId: string }).cartId;
//     console.log(cartId);

//     const own = await alice.callTool({
//         name: 'view_cart', arguments: { cartId }
//     });
//     console.log(own);

//     const mallory = await connectAs(handler2, 'mallory');
//     const blocked = await mallory.callTool({
//         name: 'view_cart',
//         arguments: { cartId }
//     });
//     console.log(blocked);

//     await alice.close();
//     await mallory.close();

// }

// console.log('Case 2');
const manualClient = (handler: Handler, principal: string) => {
    const client = new Client({
        name: principal, version: '1.0.0'
    }, {
        capabilities: { elicitation: { form: {} } },
        versionNegotiation: { mode: 'auto' },
        inputRequired: { autoFulfill: false }
    });

    const transport = new StreamableHTTPClientTransport(new URL(`http://shop.local/mcp`), {
        fetch: (url, init) => {
            return handler.fetch(new Request(url, init), {
                authInfo: {
                    token: 'stub',
                    clientId: principal,
                    scopes: ['mcp'],
                    expiresAt: 2_000_000_000
                },

            })
        }
    });

    return {
        client, transport
    }
}

const captureConfirmState = async (handler: Handler, principal: string) => {
    const { client, transport } = manualClient(handler, principal);
    await client.connect(transport);

    await client.callTool({
        name: 'redeem_voucher',
        arguments: {
            voucherId: 'v1'
        }
    }, {
        allowInputRequired: true
    });

    const round2 = await client.callTool({
        name: 'redeem_voucher',
        arguments: {
            voucherId: 'v1'
        },
        inputResponses: {
            confirm: {
                action: 'accept',
                content: { confirm: true }
            }
        }
    } as never, {
        allowInputRequired: true
    });

    await client.close();
    return (round2 as unknown as { requestState: string }).requestState

}

const replay = async (handler: Handler, principal: string, state: string) => {
    const { client, transport } = manualClient(handler, principal);
    await client.connect(transport);
    try {
        const result = await client.callTool({
            name: 'redeem_voucher',
            arguments: {
                voucherId: 'v1'
            },
            requestState: state
        } as never);
        console.log(result);

    } catch (error) {
        console.log(error);
    } finally {
        await client.close();
    }
}

// {
//     const server = createVoucherServer(true);
//     const handler = createMcpHandler(() => server);
//     const state = await captureConfirmState(handler, 'alice');
//     console.log(state);

//     for (let i = 1; i <= 3; i++) {
//         await replay(handler, 'alice', state)
//     }
// }

console.log('Case 3');
//Principal
{
    const server = createVoucherServer(true);
    const handler = createMcpHandler(() => server);
    const state = await captureConfirmState(handler, 'alice');
    console.log(state);

    await replay(handler, 'hoangan', state);

}
