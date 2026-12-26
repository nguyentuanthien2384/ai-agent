import "dotenv/config";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { createServer } from "node:http";
import z from "zod";
const PRODUCTS: Record<string, { name: string; price: number; stock: number }> = {
    SP001: { name: 'Bàn phím cơ', price: 1890000, stock: 12 },
    SP002: { name: 'Chuột không dây', price: 590000, stock: 0 },
    VIPSP003: { name: 'RAM máy tính', price: 3000000, stock: 10 },
}

const buildServer = (): McpServer => {
    const server = new McpServer({
        name: 'shop',
        version: '1.0.0'
    });
    server.registerTool('lookup_product', {
        description: 'Tra cứu sản phẩm theo mã',
        inputSchema: z.object({ productId: z.string() }),
        annotations: {
            readOnlyHint: true
        }
    },
        async ({ productId }) => {
            const product = PRODUCTS[productId];
            if (!product) {
                return {
                    content: [{ type: 'text', text: `Không có sản phẩm ${productId}` }],
                    isError: true
                }
            }
            return {
                content: [{ type: 'text', text: `${product.name}: ${product.price} VND, tồn kho: ${product.stock}` }],
                structuredContent: { productId, ...product }
            }
        });
    server.registerTool('delete_product', {
        description: 'Xóa một sản phẩm khỏi danh mục',
        inputSchema: z.object({ productId: z.string() }),
        annotations: {
            destructiveHint: true
        }
    }, async ({ productId }) => {
        return {
            content: [{ type: 'text', text: `Đã xóa ${productId}` }]
        }
    })

    return server;
}

const handler = createMcpHandler(() => buildServer());
const PORT = 3400;
createServer(toNodeHandler(handler)).listen(PORT, () => {
    console.log(`Server running PORT: ${PORT}`);

})

//readOnlyHint -> Tool không thay đổi gì
//destructiveHint -> Tool có thể xóa hoặc ghi đè dữ liệu
//idempotentHint -> Gọi nhiều lần, cho cùng 1 kết quả
//openWorldHint -> Tool tương tác với hệ thống bên ngoài