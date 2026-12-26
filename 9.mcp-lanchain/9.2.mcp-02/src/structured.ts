import "dotenv/config";
import { MCPAdapter } from "@langchain/mcp-adapters";
import { createAgent, ToolMessage } from "langchain";

const adapter = new MCPAdapter({
    servers: {
        shop: { url: 'http://localhost:3400/mcp' }
    }
});

try {
    const tools = await adapter.listTools();
    const agent = createAgent({
        model: 'claude-sonnet-5', tools
    });
    const result = await agent.invoke({
        messages: [{ role: 'user', content: 'Tra cứu sản phẩm SP001' }]
    });
    for (const message of result.messages) {
        if (ToolMessage.isInstance(message) && Array.isArray(message.artifact)) {
            const structured = message.artifact.find((entry: { type: 'mcp_structured_content' }) => entry.type === 'mcp_structured_content');
            if (structured) {
                console.log(`Dữ liệu có cấu trúc:`, JSON.stringify(structured.data));
            }
        }
    }
    console.log(result.messages.at(-1).text);

} finally {
    await adapter.close();
}

/**
 * mcp_structured_content -> giá trị structuredContent của tool
 * mcp_meta -> Phần _meta, trong đó có thông tin server
 */