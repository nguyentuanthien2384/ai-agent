import { ChatGoogle } from "@langchain/google";
import z from "zod";
import { GlobalState } from "./state.js";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { END, START, StateGraph } from "@langchain/langgraph";
import { researchDept } from "./workflow/research.js";
import { contentDept } from "./workflow/content.js";

const model = new ChatGoogle({
    model: "gemini-3.5-flash-lite",
    apiKey: process.env.GEMINI_API_KEY as string,
    temperature: 0.7
});

const modelBound = model.bindTools([
    {
        name: "route_project",
        description: "Điều phối workflow tiếp theo",
        schema: z.object({
            reason: z.string(),
            next: z.enum(['research_dept', 'content_dept', 'finish'])
        })
    }
], {
    tool_choice: "route_project"
})

const supervisorNode = async (state: typeof GlobalState.State) => {
    console.log(`[Supervisor]: Đang kiểm tra tiến độ, chất lượng....`);
    const systemPrompt = `Bạn là người quản lý chung các workflow. Yêu cầu: ${state.task}
    Quy định: 
    - Nếu 'researchData' trống -> Chuyển sang 'research_dept'
    - Nếu có data nhưng 'draftContent' trống -> Chuyển sang 'content_dept'
    - Nếu báo. cáo đầy đủ cấu trúc -> Chọn 'finish' để kết thúc`;

    const context = !state.messages.length ? [
        new SystemMessage(systemPrompt),
        new HumanMessage('Khởi tạo dự án: ' + state.task)
    ] : [
        new SystemMessage(systemPrompt),
        ...state.messages
    ];
    const response = await modelBound.invoke(context);
    const nextAgent = (response.tool_calls?.[0]?.args as any).next;
    return {
        nextAgent
    }
}

const workflow = new StateGraph(GlobalState)
    .addNode("supervisor", supervisorNode)
    .addNode("research_dept", async (state: typeof GlobalState.State) => {
        const result = await researchDept.invoke({
            task: state.task,
            researchData: state.researchData
        }) as any;
        return {
            researchData: result.researchData,
            messages: result.messages
        }
    })
    .addNode("content_dept", async (state: typeof GlobalState.State) => {
        const result = await contentDept.invoke({
            researchData: state.researchData,
            draftContent: state.draftContent
        }) as any;
        return {
            draftContent: result.draftContent,
            messages: result.messages
        }
    })
    .addEdge(START, "supervisor")
    .addConditionalEdges("supervisor", (state) => state.nextAgent, {
        research_dept: "research_dept",
        content_dept: "content_dept",
        finish: END
    })
    .addEdge("research_dept", "supervisor")
    .addEdge("content_dept", "supervisor");

export const agent = workflow.compile();