import "dotenv/config";
import { agent } from "./graph/supervisor.js";
const response = await agent.invoke({ task: "Viết báo cáo thị trường AI Agent 2026" });
console.log(response);
