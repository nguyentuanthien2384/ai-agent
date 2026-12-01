import { ChatGoogle } from "@langchain/google";
import z from "zod";
import { GlobalState } from "./state.js";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { END, START, StateGraph } from "@langchain/langgraph";
import { coderNode, editorNode, mailerNode, researerchNode, writerNode } from "./nodes.js";

const model = new ChatGoogle({
    model: "gemini-3.6-flash",
    apiKey: process.env.GEMINI_API_KEY as string,
    temperature: 0.7
});

const supervisorModelBound = model.bindTools([
    {
        name: "assign_next_agent",
        description: "Chỉ định Agent tiếp thao thực hiện công việc dựa trên tiến độ",
        schema: z.object({
            reason: z.string().describe("Lý do logic đưa ra quyết định điều phối"),
            next: z.enum(["researcher", "writer", "editor", "coder", "mailer", "finish"]).describe("Đích đến tiếp theo")
        })
    }
], {
    tool_choice: "assign_next_agent"
})

export const supervisorNode = async (state: typeof GlobalState.State) => {
    console.log(`[Node Supervisor]: Đang kiểm tra chất lượng`);

    const systemPrompt = `Bạn là quản lý điều phối của phòng. Nhiệm vụ lớn là: ${state.task}
    Nội quy điều phối dự án:
    1. Nếu chưa có dữ liệu nghiên cứu (researchData trống) -> Yêu cầu 'researcher'
    2. Nếu đã có dữ liệu nhưng chưa có bài viết (draftContent trống) -> Yêu cầu 'writer'
    3. Nếu đã có bài viết thô, thiếu cấu trúc Markdown hoặc chưa có biểu tượng trực quan -> Yêu cầu 'editor' sửa đổi
    4. Nếu bài viết đạt chuẩn nhưng chưa có code minh họa (sourceCode trống) -> Yêu cầu 'coder'
    5. Nếu báo cáo và code đã đạt yêu cầu nhưng chưa gửi báo cáo (emailStatus trống) -> Yêu cầu 'mailer'
    6. Nếu email đã gửi thành công (emailStatus chứa chữ success) -> Chọn 'finish' để kết thúc
    `;
    let context = [];
    if (!state.messages.length) {
        context = [
            new SystemMessage(systemPrompt),
            new HumanMessage(`Báo cáo tiện độ cho nhiệm vụ: ${state.task}`)
        ]
    } else {
        context = [
            new SystemMessage(systemPrompt),
            ...state.messages
        ]
    }
    const response = await supervisorModelBound.invoke(context);

    const nextAgent = (response.tool_calls?.[0]?.args as any).next;
    console.log(`[Sắp kết luận]: Chuyển giao công việc cho -> ${nextAgent}`);
    console.log(`[Lý do]: ${(response.tool_calls?.[0]?.args as any).reason}`);

    return {
        nextAgent
    }
}

const workflow = new StateGraph(GlobalState)
    .addNode("supervisor", supervisorNode)
    .addNode("reseacher", researerchNode)
    .addNode("writer", writerNode)
    .addNode("editor", editorNode)
    .addNode("coder", coderNode)
    .addNode("mailer", mailerNode)
    .addEdge(START, "supervisor")
    .addConditionalEdges("supervisor", (state) => state.nextAgent, {
        researcher: "reseacher",
        writer: "writer",
        editor: "editor",
        coder: "coder",
        mailer: "mailer",
        finish: END
    })
    .addEdge("reseacher", "supervisor")
    .addEdge("writer", "supervisor")
    .addEdge("editor", "supervisor")
    .addEdge("coder", "supervisor")
    .addEdge("mailer", "supervisor");

export const multiAgent = workflow.compile();    