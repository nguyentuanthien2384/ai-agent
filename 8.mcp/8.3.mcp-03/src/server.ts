
import { McpServer, ProtocolError, ProtocolErrorCode, ResourceTemplate, ResourceNotFoundError } from "@modelcontextprotocol/server";
import z from "zod";
const orders = new Map([
    ['DH123', { id: 'DH123', customer: 'Nguyen Van A', status: 'in_transit', total: 450000 }],
    ['DH456', { id: 'DH456', customer: 'Nguyen Van B', status: 'delivered', total: 1250000 }],
])

const ORDER_STATUS_LABEL: Record<string, string> = {
    in_transit: 'Đang giao',
    delivered: 'Đã giao',
    cancelled: 'Đã hủy'
}

export const createServer = (): McpServer => {

    const server = new McpServer({
        name: 'order-service',
        version: '1.0.0',
    });

    server.registerTool(
        'count_orders',
        {
            title: 'Count orders',
            description:
                'Return the total number of orders in the system, optionally filtered by status. ' +
                'Use when the user asks how many orders exist. ' +
                'Takes an optional status filter. ' +
                'Do not use this tool to list order details.',
            inputSchema: z.object({
                status: z.enum(['in_transit', 'delivered', 'cancelled']).optional()
            }),
            outputSchema: z.object({
                count: z.number().int(),
                status: z.string()
            }),
            annotations: {
                readOnlyHint: true
            }
        },
        async ({ status }) => {
            const matched = status ? [...orders.values()].filter(order => order.status === status) : [...orders.values()];
            const output = {
                count: matched.length,
                status: status ?? 'all'
            }
            return {
                content: [
                    {
                        type: 'text',
                        text: `${output.count} orders with status "${output.status}"`
                    }
                ],
                structuredContent: output
            }
        }
    );

    server.registerTool(
        'lookup_order',
        {
            title: 'Look up an order',
            description:
                'Look up the status and details of a single order by its order id' +
                'Use when user asks about delivery status or the amount of one specific order' +
                'Requires an order id in the from DHxxx' +
                'Do not use this tool to create or modify an order',
            inputSchema: z.object({
                orderId: z.string().describe('Order id, for example DH123').regex(/^DH\d+$/, 'Order id must look like DH123')
            }),
            annotations: {
                readOnlyHint: true
            }
        },
        async ({ orderId }) => {
            const order = orders.get(orderId);
            if (!order) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `No order with id "${orderId}". Known ids: ${[...orders.keys()].join(', ')}`
                        }
                    ],
                    isError: true
                }
            }
            const label = ORDER_STATUS_LABEL[order.status] ?? order.status;
            return {
                content: [
                    {
                        type: 'text',
                        text: `Order ${order.id}\nCustomer: ${order.customer}\nStatus: ${label}\nTotal: ${order.total.toLocaleString()}đ`
                    }
                ]
            }
        }
    )

    server.registerTool(
        'cancel_order',
        {
            title: "Cancel an order",
            description:
                'Cancel an order that has not been delivered yet. ' +
                'Use when the user explicitly asks to cancel a specific order. ' +
                'Requires an order id. ' +
                'Do not use this tool to look up or count orders.',
            inputSchema: z.object({
                orderId: z.string()
            }),
            annotations: {
                readOnlyHint: false,
                destructiveHint: true,
                idempotentHint: true
            }
        },
        async ({ orderId }) => {
            const order = orders.get(orderId);
            if (!order) {
                throw new Error(`Cannot cancel "${orderId}": no such order`);
                // throw new ProtocolError(ProtocolErrorCode.InvalidParams, `Cannot cancel "${orderId}": no such order`)
            }
            if (order.status === 'delivered') {
                throw new Error(`Cannot cancel "${orderId}": it has already been delivered`)
            }
            order.status = 'cancelled';
            return {
                content: [
                    {
                        type: 'text',
                        text: `Order ${orderId} cancelled`
                    }
                ]
            }
        }
    )

    server.registerResource(
        'order',
        new ResourceTemplate('order://{orderId}', { list: undefined }),
        { description: 'The raw record of one order' },
        async (uri, { orderId }) => {
            const id = String(orderId);
            const pattern = /^DH\d+$/;
            if (!pattern.test(id)) {
                throw new ProtocolError(ProtocolErrorCode.InvalidParams, `Order ids look like DH123, got "${id}"`)
            };
            const order = orders.get(id);
            if (!order) {
                // throw new ProtocolError(ProtocolErrorCode.InvalidParams, `No order ${id}`)
                throw new ResourceNotFoundError(uri.href);
            }

            return {
                contents: [
                    {
                        uri: uri.href,
                        mimeType: 'application/json',
                        text: JSON.stringify(order)
                    }
                ]
            }
        }
    )

    server.registerPrompt(
        'explain_order_status',
        {
            title: 'Explain order status',
            description: 'Draft a customer-facing explanation of one order status',
            argsSchema: z.object({
                orderId: z.string().describe('Order id, for example DH123'),
                tone: z.enum(['formal', 'friendly']).describe('Tone of the reply')
            })
        },
        ({ orderId, tone }) => {
            return {
                messages: [
                    {
                        role: 'user' as const,
                        content: {
                            type: 'text' as const,
                            text: `Look up order ${orderId} an explain its status to the customer in a ${tone}. Keep it under four sentences.`
                        }
                    }
                ]
            }
        }
    )

    return server;
}