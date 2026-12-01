import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { ChatGoogle } from "@langchain/google";
import { BaseMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";

const ContentState = Annotation.Root({
    researchData: Annotation<string>(),
    draftContent: Annotation<string>(),
    messages: Annotation<BaseMessage[]>({
        reducer: (oldMessages, newMessages) => oldMessages.concat(newMessages),
        default: () => []
    })
})

const model = new ChatGoogle({
    model: "gemini-3.5-flash-lite",
    apiKey: process.env.GEMINI_API_KEY as string,
    temperature: 0.7
});


const writerNode = async (state: typeof ContentState.State) => {
    console.log(`[Sub-Flow Writer]: Writer đang tạo bản phác thảo thô....`);
    const response = await model.invoke(
        [
            new SystemMessage(`Viết báo cáo ngắn gọn dựa trên số liệu được cung cấp`),
            new HumanMessage(`${state.researchData}`)
        ]
    );
    return {
        draftContent: response.content,
        messages: [new HumanMessage({
            content: "Content Dept: Đã soạn xong văn bản",
            name: "Writer"
        })]
    }
}

const editorNode = async (state: typeof ContentState.State) => {
    console.log(`Sub-Flow Editor]: Editor đang định dạng Markdown....`);
    const response = await model.invoke([
        new SystemMessage('Thêm tiêu đề markdown và biểu tượng phù hợp với bài viết này:'),
        new HumanMessage(`${state.draftContent}`)
    ]);
    return {
        draftContent: response.content,
        messages: [new HumanMessage({
            content: "Content Dept: Bản báo cáo cuối cùng đã được phê duyệt",
            name: "Editor"
        })]
    }
}

const contentWorkflow = new StateGraph(ContentState)
    .addNode('writer', writerNode)
    .addNode('editor', editorNode)
    .addEdge(START, "writer")
    .addEdge('writer', 'editor')
    .addEdge('editor', END);

export const contentDept = contentWorkflow.compile();