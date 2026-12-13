import { McpServer } from "@modelcontextprotocol/server";
import z from "zod";

const CATELOG: Record<string, { name: string; price: number }> = {
    SP001: {
        name: 'Bàn phím cơ',
        price: 1_890_000
    },
    SP002: {
        name: 'Chuột không dây',
        price: 590_000
    },
}

export const createServer = (): McpServer => {
    const server = new McpServer({
        name: 'catelog',
        version: '1.0.0'
    });

    server.registerTool(
        'lookup_product',
        {
            description: 'Look up one product by its code',
            inputSchema: z.object({
                productId: z.string()
            })
        },
        async ({ productId }) => {
            const product = CATELOG[productId];
            if (!product) {
                return {
                    content: [{ type: 'text', text: `No product ${productId}` }],
                    isError: true
                }
            }

            return {
                content: [{ type: 'text', text: `${product.name}: ${product.price} VND` }]
            }
        }
    )

    return server;
}