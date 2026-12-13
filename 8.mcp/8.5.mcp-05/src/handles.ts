import { McpServer, createRequestStateCodec, inputRequired, acceptedContent } from "@modelcontextprotocol/server";

import type { AuthInfo, CallToolRequest, CallToolResult, InputRequiredResult, ServerContext } from "@modelcontextprotocol/server";
import z from "zod";

interface Cart {
    id: string;
    owner: string;
    items: string[];
}

const weakCarts = new Map<string, Cart>();

let weakCounter = 0;

export const createUnsafeServer = (): McpServer => {
    const server = new McpServer({
        name: 'shop-unsafe',
        version: '1.0.0'
    });

    server.registerTool(
        'create_cart',
        {
            description: 'Create a cart',
            annotations: {
                readOnlyHint: false
            }
        },
        async (ctx) => {
            const owner = ctx.http?.authInfo?.clientId ?? 'anonymus';
            const id = `cart_${++weakCounter}`; //1. Tăng tuần tự -> Dễ bị đoán
            weakCarts.set(id, { id, owner, items: [] });
            return {
                content: [{ type: 'text', text: `Created ${id}` }],
                structuredContent: { cartId: id }
            }
        }
    )

    server.registerTool(
        'view_cart',
        {
            description: 'View a cart',
            inputSchema: z.object({
                cartId: z.string()
            }),
            annotations: {
                readOnlyHint: true
            }
        },
        async ({ cartId }) => {
            const cart = weakCarts.get(cartId);
            if (!cart) {
                return {
                    content: [{ type: 'text', text: `No cart ${cartId}` }],
                    isError: true
                }
            }
            //2. Không kiểm tra Kiểm tra owner
            return {
                content: [{ type: 'text', text: `${cart.id} owned by ${cart.owner}: [${cart.items.join(', ')}]` }]
            }
        }
    )

    return server;
}

const safeCarts = new Map<string, Cart>();

const key = (owner: string, handle: string) => `${owner}:${handle}`;

const requireCaller = (authInfo: AuthInfo | undefined): string => {
    if (!authInfo?.clientId) {
        throw new Error('Unauthenticated');
    }
    return authInfo.clientId;
}

export const createSafeServer = (): McpServer => {
    const server = new McpServer({
        name: 'shop-safe',
        version: '1.0.0'
    });

    server.registerTool(
        'create_cart',
        {
            description: 'Create a cart',
            annotations: {
                readOnlyHint: false
            }
        },
        async (ctx) => {
            const owner = requireCaller(ctx.http?.authInfo);
            const id = `cart_${crypto.randomUUID()}`;
            safeCarts.set(key(owner, id), { id, owner, items: [] })
            return {
                content: [{ type: 'text', text: `Created ${id}` }],
                structuredContent: { cartId: id }
            }
        }
    )

    server.registerTool(
        'view_cart',
        {
            description: 'View a cart',
            inputSchema: z.object({
                cartId: z.string()
            }),
            annotations: {
                readOnlyHint: true
            }
        },
        async ({ cartId }, ctx) => {
            const owner = requireCaller(ctx.http?.authInfo)
            const cart = safeCarts.get(key(owner, cartId));
            if (!cart) {
                return {
                    content: [{ type: 'text', text: `No cart ${cartId} for ${owner}` }],
                    isError: true
                }
            }

            return {
                content: [{ type: 'text', text: `${cart.id} owned by ${cart.owner}: [${cart.items.join(', ')}]` }]
            }
        }
    )

    return server;
}

//method + clientId --> tools/call\0alice
const bindToPrincipalAndMethod = (ctx: ServerContext) => {
    return `${ctx.mcpReq.method}\0${ctx.http?.authInfo?.clientId ?? ''}`
}
export const boundCodec = createRequestStateCodec<{ step: string; jti: string }>({
    key: crypto.getRandomValues(new Uint8Array(32)),
    ttlSeconds: 600,
    bind: bindToPrincipalAndMethod
});
//mint: bind(ctx) -> "tools/call\0alice" -> HMAC
//verify: bind(ctx) -> "tools/call\0alice" -> khớp
//                  -> "tools/call\0hoangan" -> bị từ chối

const confirmSchema = z.object({
    confirm: z.boolean()
})

const spentTokens = new Set<string>()

const consumeOnce = (jti: string) => {
    if (spentTokens.has(jti)) {
        return false;
    }
    spentTokens.add(jti);
    return true;
}

export const createVoucherServer = (singleUse: boolean): McpServer => {
    const server = new McpServer({
        name: 'voucher',
        version: '1.0.0'
    }, {
        requestState: {
            verify: boundCodec.verify
        }
    });

    server.registerTool(
        'redeem_voucher',
        {
            description: 'Redeem a voucher after the operator confirms',
            inputSchema: z.object({
                voucherId: z.string()
            })
        },
        async ({ voucherId }, ctx): Promise<CallToolResult | InputRequiredResult> => {
            const state = ctx.mcpReq.requestState<{ step: string; jti: string }>();
            if (state?.step !== 'confirmed') {
                const confirmed = acceptedContent(ctx.mcpReq.inputResponses, 'confirm', confirmSchema);
                if (!confirmed?.confirm) {
                    return inputRequired({
                        inputRequests: {
                            confirm: inputRequired.elicit({
                                message: `Redeem ${voucherId}`,
                                requestedSchema: confirmSchema
                            })
                        }
                    })
                }

                return inputRequired({
                    inputRequests: {
                        ack: inputRequired.elicit({
                            message: `Acknownledge the terms`,
                            requestedSchema: confirmSchema
                        })
                    },
                    requestState: await boundCodec.mint({
                        step: 'confirmed',
                        jti: crypto.randomUUID()
                    }, ctx)
                })
            }

            if (singleUse && !consumeOnce(state.jti)) {
                return {
                    content: [{ type: 'text', text: `This confirm has alrady been used.` }]
                }
            }

            return {
                content: [{ type: 'text', text: `${voucherId} redeemed` }]
            }
        }
    )

    return server;
}