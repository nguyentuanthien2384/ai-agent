import "dotenv/config";
import { MCPAdapter } from "@langchain/mcp-adapters";
import { createAgent } from "langchain";

const adapter = new MCPAdapter({
    servers: { shop: { url: 'http://localhost:3400/mcp' } }
});

try {
    const tools = await adapter.listTools();
    const agent = createAgent({
        model: 'claude-sonnet-5',
        tools
    });
    const result = await agent.invoke({
        messages: [
            {
                role: 'user',
                content: 'Sản phẩm SP001 còn bao nhiêu cái trong kho?'
            }
        ]
    });
    console.log(result);

} finally {
    await adapter.close();
}

/*
1. Agent gửi câu hỏi và danh sách tool cho mô hình
2. Mô hình trả về yêu cầu gọi tool:
   { name: "shop_lookup_product", args: { productId: "SP001" } }
3. LangChain tìm tool trùng tên, gọi .invoke()
4. Adapter chuyển thành lời gọi MCP tools/call tới server
5. Server chạy handler, trả kết quả
6. Adapter chuyển kết quả thành ToolMessage
7. LangChain gửi ToolMessage về cho mô hình
8. Mô hình viết câu trả lời cuối cùng
*/