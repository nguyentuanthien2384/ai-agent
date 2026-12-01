import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { GlobalState } from "./state.js";
import { ChatGoogle } from "@langchain/google";
import { sendMailTool } from "../tools/mailerTool.js";

//LLM
const model = new ChatGoogle({
    model: "gemini-3.6-flash",
    apiKey: process.env.GEMINI_API_KEY as string,
    temperature: 0.7
});

//Researcher
export const researerchNode = (state: typeof GlobalState.State) => {
    console.log(`[Node Researcher]: Đang thu thập dữ liệu thị trường`);

    const data = `[Dữ liệu Rag]: Thị trường AI Agent năm 2026 tăng trường 300%. Chi phí vận hành giảm 40%. Thách thức lớn nhất nằm ở quản lý bộ nhớ Memory`
    return {
        researchData: data,
        messages: [new HumanMessage({
            content: "Đã thu thập xong số liệu thị trường",
            name: "Researcher"
        })]
    }
}

//Writer
export const writerNode = async (state: typeof GlobalState.State) => {
    console.log(`[Node Writer]: Đang soạn thảo văn bản từ số liệu thô...`);

    const feedback = state.draftContent ? `Yêu cầu: Hãy tối ưu hóa dựa trên góp ý sửa đổi của Editor` : ``;
    const response = await model.invoke([
        new SystemMessage(`Bạn là chuyên gia viết báo cáo. Hãy sử dụng tài liệu nghiên cứu sau để viết 1 bài phân tích bằng Tiếng Việt`),
        new HumanMessage(`${state.researchData} ${feedback}`)
    ]);
    return {
        draftContent: response.content,
        messages: [new HumanMessage({
            content: "Đã phác thảo bản báo cáo mới",
            name: "Writer"
        })]
    }
}

//Editor
export const editorNode = async (state: typeof GlobalState.State) => {
    console.log(`[Node Editor]: Đang rà soát chính tả và định dạng Markdown`);

    const response = await model.invoke([
        new SystemMessage("Bạn là biên tập viên. Hãy đọc phác thảo sau, định dạng lại Markdown chuẩn (#, ##, **), thêm biểu tượng trực quan. Nếu bài viết quá ngắn, hãy ghi chú bắt Writer viết lại dài hơn."),
        new HumanMessage(`Bản phác thảo: ${state.draftContent}`)
    ]);
    return {
        draftContent: response.content,
        messages: [new HumanMessage({
            content: "Đã biên tập và tối ưu hóa cấu trúc",
            name: "Editor"
        })]
    }
}

//Coder
export const coderNode = async (state: typeof GlobalState.State) => {
    console.log(`[Node Coder]: Đang lập trình code Python`);

    const response = await model.invoke([
        new SystemMessage("Bạn là kỹ sư phần mềm. Hãy viết đoạn code Python sạch sử dụng thư viện matplotlib để vẽ biểu đồ minh họa số liệu tăng trường. Chỉ trả về code, không giải thích"),
        new HumanMessage(`Báo cáo: ${state.draftContent}`)
    ]);
    return {
        sourceCode: response.content,
        messages: [new HumanMessage({
            content: "Đã hoàn thành viết code Python",
            name: "Coder"
        })]
    }
}

//Mailer
export const mailerNode = async (state: typeof GlobalState.State) => {
    console.log(`[Node Mailer]: Đang kích hoạt tool gửi email`);

    const modelWithTools = model.bindTools([sendMailTool]);
    const response = await modelWithTools.invoke([
        new SystemMessage(`Bạn là thư ký AI. Hãy sử dụng công cụ send_email để gửi email cuối cùng cho quản lý: contact@unicode.vn`),
        new HumanMessage(`Nội dung: ${state.draftContent}`)
    ]);
    let result = 'Đang thực hiện gửi...';
    if (response.tool_calls && response.tool_calls.length) {
        const firstCall = response.tool_calls?.[0];
        if (!firstCall) {
            return {};
        }
        const toolResult = await sendMailTool.invoke(firstCall);
        result = typeof toolResult === 'string' ? toolResult : String(toolResult.content);
    }
    return {
        emailStatus: result,
        messages: [new HumanMessage({
            content: `Đã gửi email báo cáo: ${result}`,
            name: "Mailer"
        })]
    }
}