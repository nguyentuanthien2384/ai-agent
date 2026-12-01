import "dotenv/config";
import { TavilySearch } from "@langchain/tavily";
import { ChatGoogle } from "@langchain/google";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

const tool = new TavilySearch({
    maxResults: 3,
    includeRawContent: true
});

const model = new ChatGoogle({
    model: "gemini-3.5-flash",
    apiKey: process.env.GEMINI_API_KEY as string,
    temperature: 0.7
});

const search = await tool.invoke({
    query: "Thị trường AI Agent 2026 bằng Tiếng Việt"
} as any);

const rawContent = JSON.stringify(search.results);

const prompt = `Bạn là trợ lý lọc tin. Hãy đọc khối văn bản thô lấy được từ Internet dưới đây.
Hãy loại bỏ các đoạn mã lỗi, thanh điều hướng, thông tin quảng cáo, bản quyền, từ ngữ rác.
Chỉ giữ lại các luận điểm chính, số liệu thống kê và các thông tin cốt lõi liên quan đến yêu cầu.
Không lấy các thông tin liên quan đến sự kiện.
Trình bày dưới dạng gạch đầu dòng Markdown ngắn gọn bằng Tiếng Việt.
`;

const response = await model.invoke([
    new SystemMessage(prompt),
    new HumanMessage(`Văn bản thô: ${rawContent}`)
]);

console.log(response);
