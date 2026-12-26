import { Command, MemorySaver, MessagesZodMeta, MessagesZodState, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { createMCPElicitationResume, MCPAdapter, MCPElicitationInterrupt } from "@langchain/mcp-adapters";
const adapter = new MCPAdapter({
    servers: {
        shop: { url: 'http://localhost:3400/mcp' }
    }
})

try {
    const tools = await adapter.listTools();
    const book = tools[0];

    const graph = new StateGraph(MessagesZodState)
        .addNode('tools', new ToolNode(tools))
        .addEdge('__start__', 'tools')
        .addEdge('tools', '__end__')
        .compile({ checkpointer: new MemorySaver() })

    const config = {
        configurable: {
            thread_id: 'dat-ban-1'
        }
    }

    const paused = await graph.invoke({
        messages: [
            {
                role: 'assistant',
                content: '',
                tool_calls: [{
                    name: book.name,
                    args: { seats: 4 },
                    id: 'c1'
                }]
            } as never
        ]
    }, config);

    const interrupts = (paused as typeof paused & {
        __interrupt__?: { value: unknown }[];
    }).__interrupt__ ?? [];

    const question = interrupts[0].value as MCPElicitationInterrupt;

    const [key] = Object.keys(question.requests);

    const resume = createMCPElicitationResume(interrupts[0], {
        [key]: {
            action: 'accept' as const,
            content: { date: '2026-12-30' }
        }
    });

    const done = await graph.invoke(new Command({ resume }), config);

    console.log(done.messages.at(-1)?.text);


} finally {
    await adapter.close();
}

//accept -> Người dùng cung cấp thông tin. Phải có content
//decline -> Người dùng từ chối
//cancel -> Hủy thao tác