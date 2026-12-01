import "dotenv/config";
import { multiAgent } from "./graph/supervisor.js";

const result = await multiAgent.invoke({
    task: "Hãy viết 1 bài phân tích báo cáo chuyên sâu và gửi email số liệu thị trường AI Agent 2026"
});

console.log(`Email Status: `, result.emailStatus);
console.log(`Bài viết cuối cùng: `, result.draftContent);
console.log(`Source code: `, result.sourceCode);


