import "dotenv/config";
import { createMCPElicitationResume, MCPAdapter, MCPElicitationInterrupt } from "@langchain/mcp-adapters";
import { createAgent } from "langchain";
import { Command, MemorySaver } from "@langchain/langgraph";

const adapter = new MCPAdapter({
    servers: {
        booking: { url: 'http://localhost:3400/mcp' }
    }
})

try {
    const tools = await adapter.listTools();

    const agent = createAgent({
        model: 'claude-sonnet-5',
        tools,
        checkpointer: new MemorySaver
    });

    const config = {
        configurable: {
            thread_id: 'dat-ban-1'
        }
    }

    const paused = await agent.invoke(
        { messages: [{ role: 'user', content: 'Tôi muốn đặt bàn' }] },
        config
    );

    const interrupts = paused.__interrupt__ ?? [];

    console.log(JSON.stringify(interrupts, null, 2));

    if (interrupts.length === 0) {
        console.log(`Không hỏi gì. Kết quả: `, paused.messages.at(-1)?.text);
    } else {
        console.log(`Server hỏi lại`);
        // const question = interrupts[0].value as MCPElicitationInterrupt;
        // console.log(`Server hỏi: `, question.requests[Object.keys(question.requests)[0]]);
        // const [key] = Object.keys(question.requests);

        const answers = {
            when: { action: 'accept' as const, content: { date: '2026-12-30' } },
            seats: { action: 'accept' as const, content: { seats: 4 } }
        }

        // const resume = createMCPElicitationResume(interrupts[0], {
        //     [key]: { action: 'accept' as const, content: { date: '2026-12-30' } }
        // });

        const resume = Object.assign({}, ...(paused.__interrupt__ ?? []).map(pending => createMCPElicitationResume(pending, answers)))

        const done = await agent.invoke(new Command({ resume }), config);

        console.log(`Kết quả: ${done.messages.at(-1)?.text}`);

    }

} finally {
    await adapter.close();
}

/*
Luồng chạy
1. Người dùng: Đặt bàn cho 4 người
2. Mô hình gọi tool
3. Server trả về câu hỏi
4. Agent dừng lại
5. Ứng dụng hỏi người
6. Agent chạy tiếp, tool chạy lần 2
7. Mô hình viết câu trả lời cuối cùng

2 loại điểm dừng
- mcp_elicitation: Server hỏi
- Trường hợp còn lại: Cổng duyệt (Nút đồng ý và từ chối)
*/