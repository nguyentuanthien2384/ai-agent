import { AIMessage, BaseMessage, HumanMessage } from "@langchain/core/messages";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

const AgentState = Annotation.Root({
    takeDescription: Annotation<string>(),
    messages: Annotation<BaseMessage[]>({
        reducer: (oldMessage, newMessage) => {
            return oldMessage.concat(newMessage);
        },
        default: () => []
    })
})

const inputNode = async (state: typeof AgentState.State) => {
    console.log('[Node 1]: Tiếp nhận nhiệm vụ ban đầu...');
    return {
        // takeDescription: "Phân tích kế hoạch kinh doanh 2026",
        messages: [new HumanMessage("Hệ thống khởi động")]
    }
}

const aiProcessNode = async (state: typeof AgentState.State) => {
    console.log('[Node 2]: AI đọc dữ liệu từ kho State');
    console.log(`- Nhiệm vụ tại của AI: ${state.takeDescription}`);
    console.log(`- Số lượng messages hiện tại: ${state.messages.length}`);
    return {
        messages: [new AIMessage("Tôi đã phân tích xong")]
    }
}

const graphWorkflow = new StateGraph(AgentState)
    .addNode("start_receiver", inputNode)
    .addNode("ai_brain", aiProcessNode)
    .addEdge(START, "start_receiver")
    .addEdge("start_receiver", "ai_brain")
    .addEdge("ai_brain", END);

const agentApp = graphWorkflow.compile();

const output = await agentApp.invoke({
    takeDescription: "Chưa có nhiệm vụ"
});

console.log(`takeDescription`, output.takeDescription);
console.log(`messages`, output.messages);

