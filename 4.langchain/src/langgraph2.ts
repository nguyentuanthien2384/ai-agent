import { BaseMessage, HumanMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { ChatOpenAI } from "@langchain/openai";
import "dotenv/config";
import { z } from "zod";

const AgentState = Annotation.Root({
    messages: Annotation<BaseMessage[]>({
        reducer: (oldMessages, newMessages) => oldMessages.concat(newMessages),
        default: () => []
    })
})

const checkOrderStatusTool = tool(async ({ orderId }) => {
    if (orderId === 'DH001') {
        return JSON.stringify({
            status: "Đang giao",
            carrier: "Viettel Post"
        })
    }
    return JSON.stringify({
        error: "Không tìm thấy đơn hàng"
    })
}, {
    name: "check_order_status",
    description: "Chỉ dùng công cụ này khi khách hàng cung cấp mã đơn hàng và kiểm tra tình trạng vận chuyển, giao hàng",
    schema: z.object({
        orderId: z.string().describe("Mã đơn hàng, ví dụ: DH001")
    })
})

const toolList = [checkOrderStatusTool];

const model = new ChatOpenAI({
    model: "glm-4.5-flash",
    configuration: {
        baseURL: "https://platform.beeknoee.com/v1"
    },
    temperature: 0.7
});

const modelWithTools = model.bindTools(toolList);

//Tạo node
const callLlmNode = async (state: typeof AgentState.State) => {
    const response = await modelWithTools.invoke(state.messages);
    return {
        messages: [response]
    }
}

const customToolNode = new ToolNode(toolList);

//Hàm điều hướng
const routeAfterLlm = (state: typeof AgentState.State) => {
    //Lấy tin nhắn cuối do LLM trả về
    const lastMessage = state.messages.at(-1);
    if (!lastMessage) {
        return 'finish';
    }
    if ('tool_calls' in lastMessage && (lastMessage as any).tool_calls.length) {
        return 'tools';
    }

    return 'finish';
}

const workflow = new StateGraph(AgentState)
    .addNode("call_llm", callLlmNode)
    .addNode("tools", customToolNode)
    .addEdge(START, "call_llm")
    .addConditionalEdges("call_llm", routeAfterLlm, {
        tools: "tools",
        finish: END
    })
    .addEdge("tools", "call_llm");

const agentApp = workflow.compile();

const output = await agentApp.invoke(({
    messages: [new HumanMessage("Xem giúp tôi đơn hàng DH001 xem nó đang ở đâu?")]
}));

console.log(output);
