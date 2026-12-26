import { MCPAdapter } from "@langchain/mcp-adapters";

const adapter = new MCPAdapter({
    servers: {
        shop: { url: 'http://localhost:3400/mcp' }
    }
});


try {
    const tools = await adapter.listTools();
    const lookup = tools.find(tool => tool.name === 'shop_lookup_product');

    //Lỗi nghiệp vụ
    // const message = await lookup?.invoke({
    //     name: 'shop_lookup_product',
    //     args: { productId: 'SP999' },
    //     id: 'call_2',
    //     type: 'tool_call'
    // });
    // console.log(message.status);
    // console.log(message.text);

    // await lookup?.invoke({ productId: 'SP999' })

} finally {
    await adapter.close();
}