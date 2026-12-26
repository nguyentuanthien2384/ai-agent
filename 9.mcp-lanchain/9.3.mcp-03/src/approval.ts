import "dotenv/config";
import { MCPAdapter } from "@langchain/mcp-adapters";
import { isDestructive } from "./is-destructive.js";
import { createAgent, humanInTheLoopMiddleware, InterruptOnConfig, WhenPredicate } from "langchain";
import { Command, MemorySaver } from "@langchain/langgraph";
const adapter = new MCPAdapter({
    servers: {
        shop: { url: 'http://localhost:3400/mcp' }
    }
})

try {
    const tools = await adapter.listTools();
    const destructive = new Set(tools.filter(tool => isDestructive(tool)).map(tool => tool.name));

    const needsApproval: WhenPredicate = request => {
        if (!destructive.has(request.toolCall.name)) {
            return false;
        }
        const productId = request.toolCall.args?.productId;
        if (typeof productId !== 'string') {
            return true;
        }

        return productId.startsWith('VIP');
    };

    const gate: InterruptOnConfig = {
        allowedDecisions: ['approve', 'reject'],
        when: needsApproval
    }

    const interruptOn = Object.fromEntries(tools.map(tool => [tool.name, gate]));

    const agent = createAgent({
        model: 'claude-sonnet-5',
        tools,
        middleware: [humanInTheLoopMiddleware({ interruptOn })],
        checkpointer: new MemorySaver
    });

    const config = {
        configurable: {
            thread_id: 'phien-1'
        }
    };

    const paused = await agent.invoke({
        messages: [{ role: 'user', content: 'Xóa sản phẩm VIPSP003' }],
    }, config);

    const interrupts = paused.__interrupt__ ?? [];

    if (interrupts.length === 0) {
        console.log(`Agent không dừng: ${paused.messages.at(-1).text}`);
    } else {
        console.log(`Agent đã dừng. Chờ duyệt`);
        console.log(JSON.stringify(interrupts[0].value));
        const decisions = interrupts.map(() => ({ type: 'approve' as const }))
        const done = await agent.invoke(new Command({ resume: { decisions } }), config);
        console.log(done.messages.at(-1).text);
    }

} finally {
    await adapter.close();
}