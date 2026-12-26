import { MCPAdapter } from "@langchain/mcp-adapters";

const adapter = new MCPAdapter({
    servers: {
        shop: { url: 'http://localhost:3400/mcp' }
    }
});

try {
    const tools = await adapter.listTools();
    const lookup = tools.find(tool => tool.name === 'shop_lookup_product');

    // const plan = await lookup?.invoke({ productId: 'SP001' });
    // console.log(plan);

    const message = await lookup?.invoke({
        name: 'shop_lookup_product',
        args: { productId: 'SP001' },
        id: 'call_1', type: 'tool_call'
    });
    console.log(message);

} finally {
    await adapter.close();
}