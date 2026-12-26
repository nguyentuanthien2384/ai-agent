import { MCPAdapter } from "@langchain/mcp-adapters";
const adapters = new MCPAdapter({
    servers: {
        shop: { url: 'http://localhost:3400/mcp' }
    }
})

try {
    const tools = await adapters.listTools();
    // console.log(tools);

    const lookup = tools.find(tool => tool.name === 'shop_lookup_product');
    if (!lookup) {
        throw new Error('Không tìm thấy tool');
    }
    const result = await lookup.invoke({ productId: 'SP001' });
    console.log(result);
} finally {
    await adapters.close();
}