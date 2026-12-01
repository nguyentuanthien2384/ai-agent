import { BaseMessage, HumanMessage } from "@langchain/core/messages";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph"

//Research Workflow
const ResearchState = Annotation.Root({
    task: Annotation<string>(),
    researchData: Annotation<string>(),
    messages: Annotation<BaseMessage[]>({
        reducer: (oldMessages, newMessages) => oldMessages.concat(newMessages),
        default: () => []
    })
})
const fetchDataNode = async () => {
    console.log(`[Sub-Flow Research]: Đang lấy dữ liệu....`);
    const data = `Dữ liệu Research: Thị trường AI Agent năm 2026 tăng trường 300%. Chi phí vận hành giảm 40%. Thách thức lớn nhất nằm ở quản lý bộ nhớ Memory`;
    return {
        researchData: data,
        messages: [new HumanMessage({
            content: "Research Dept: Đã nạp xong số liệu",
            name: "Researcher"
        })]
    }
}

const researchWorkflow = new StateGraph(ResearchState)
    .addNode("fetch_data", fetchDataNode)
    .addEdge(START, "fetch_data")
    .addEdge("fetch_data", END);

export const researchDept = researchWorkflow.compile();    