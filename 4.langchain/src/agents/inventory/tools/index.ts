import { ChatOpenAI } from "@langchain/openai";
import { getStockCountTool } from "./orderTool.js";

export const toolList = [getStockCountTool];
export const modelWithTools = new ChatOpenAI({
    model: "glm-4.5-flash",
    configuration: {
        baseURL: process.env.OPENAI_BASE_URL
    },
    temperature: 0.7
}).bindTools(toolList);