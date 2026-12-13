import { acceptedContent, createRequestStateCodec, inputRequired, inputResponse, McpServer, type CallToolResult, type InputRequiredResult } from "@modelcontextprotocol/server";
import z from "zod";

export const stateCodec = createRequestStateCodec<{
    step: string;
    orderId: string;
}>({
    key: crypto.getRandomValues(new Uint8Array(32)),
    ttlSeconds: 600,
})

const orders = new Map([
    ['DH123', { id: 'DH123', customer: 'Nguyen Van A', status: 'in_transit', total: 450000 }],
    ['DH456', { id: 'DH456', customer: 'Nguyen Van B', status: 'delivered', total: 1250000 }],
])
const confirmSchema = z.object({
    confirm: z.boolean().meta({
        title: 'Yes, delete it'
    })
})
const reasonSchema = z.object({
    reason: z.string().meta({
        title: 'Reason for deletion'
    })
})
const nameSchema = z.object({
    name: z.string()
});
const regionSchema = z.object({ region: z.string() })

let provisionEntries = 0;
let archiveEntries = 0;

const resetCounters = () => {
    provisionEntries = 0;
    archiveEntries = 0;
}

export const createServer = (): McpServer => {
    const server = new McpServer({
        name: 'mrtr-demo',
        version: '1.0.0'
    }, {
        requestState: { verify: stateCodec.verify }
    });

    server.registerTool(
        'delete_order',
        {
            title: 'Delete an order',
            description:
                'Delete an order after the operator confirms. ' +
                'Use when the user explicitly asks to delete a specific order. ' +
                'Requires an order id. ' +
                'Do not use this tool to cancel or look up an order.',
            inputSchema: z.object({
                orderId: z.string()
            }),
            annotations: {
                readOnlyHint: false,
                destructiveHint: true
            }
        },
        async ({ orderId }, ctx): Promise<CallToolResult | InputRequiredResult> => {
            const confirmed = acceptedContent(ctx.mcpReq.inputResponses, 'confirm', confirmSchema);
            // console.log(`acceptedContent`, confirmed);

            if (confirmed?.confirm !== true) {
                const view = inputResponse(ctx.mcpReq.inputResponses, 'confirm');
                // console.log('view', view);

                if (view.kind === 'elicit' && view.action !== 'accept') {
                    return {
                        content: [
                            {
                                type: 'text',
                                text: `Deletion ${view.action} by the operator`,
                            }
                        ],
                        isError: true
                    }
                }

                return inputRequired({
                    inputRequests: {
                        confirm: inputRequired.elicit({
                            message: `Delete order ${orderId}? This cannot be undone.`,
                            requestedSchema: confirmSchema
                        })
                    }
                })
            }

            if (!orders.delete(orderId)) {
                return {
                    content: [{ type: 'text', text: `No order ${orderId}.` }],
                    isError: true
                }
            }
            return {
                content: [{ type: 'text', text: `Order ${orderId} deleted.` }]
            }
        }
    )

    server.registerTool('provision_database', {
        title: "Provision a database",
        description:
            'Provision a new database instance. ' +
            'Use when the user asks to create a database. ' +
            'The server will ask for the name and region it needs. ' +
            'Do not use this tool to list or delete databases.',
        inputSchema: z.object({})
    }, async (_args, ctx): Promise<CallToolResult | InputRequiredResult> => {
        console.log('[Server] provision_database handler');
        const name = acceptedContent(ctx.mcpReq.inputResponses, 'name', nameSchema);
        const region = acceptedContent(ctx.mcpReq.inputResponses, 'region', regionSchema);

        if (!name || !region) {
            return inputRequired({
                inputRequests: {
                    ...(!name && {
                        name: inputRequired.elicit({
                            message: 'Database name?',
                            requestedSchema: nameSchema
                        })
                    }),
                    ...(!region && {
                        region: inputRequired.elicit({
                            message: 'Which region?',
                            requestedSchema: regionSchema
                        })
                    })
                }
            })
        }

        return {
            content: [{ type: 'text', text: 'Provisioned ' + name.name + ' in ' + region.region }]
        }
    })

    server.registerTool(
        'archive_order',
        {
            title: "Archive an order",
            description:
                'Archive an order. The operator must confirm first, then give a reason. ' +
                'Use when the user asks to archive a specific order. ' +
                'Requires an order id. ' +
                'Do not use this tool to delete an order.',
            inputSchema: z.object({
                orderId: z.string()
            })
        },
        async ({ orderId }, ctx): Promise<CallToolResult | InputRequiredResult> => {
            console.log(`[Server] archive_order handler entry: ${++archiveEntries}`);
            const state = ctx.mcpReq.requestState<{
                step: string;
                orderId: string
            }>();

            //step 1
            if (state?.step !== 'confirmed') {
                const confirmed = acceptedContent(ctx.mcpReq.inputResponses, 'confirm', confirmSchema);
                if (confirmed?.confirm !== true) {
                    return inputRequired({
                        inputRequests: {
                            confirm: inputRequired.elicit({
                                message: `Archive order ${orderId}`,
                                requestedSchema: confirmSchema
                            })
                        }
                    })
                }

                return inputRequired({
                    inputRequests: {
                        reason: inputRequired.elicit({
                            message: `Reason for archiving?`,
                            requestedSchema: reasonSchema
                        })
                    },
                    requestState: await stateCodec.mint({
                        step: 'confirmed',
                        orderId
                    })
                })
            }

            //step 2
            const reason = acceptedContent(ctx.mcpReq.inputResponses, 'reason', reasonSchema);
            if (!reason) {
                return inputRequired({
                    inputRequests: {
                        reason: inputRequired.elicit({
                            message: 'Reason for archiving?',
                            requestedSchema: reasonSchema
                        })
                    },
                    requestState: await stateCodec.mint({
                        step: 'confirmed',
                        orderId
                    })
                })
            }

            return {
                content: [{ type: 'text', text: `Order ${state.orderId} archived. Reason: ${reason.reason}` }]
            }
        }
    )

    return server;
}