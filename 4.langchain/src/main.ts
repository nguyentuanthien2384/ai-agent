import "dotenv/config";
import { HumanMessage } from "@langchain/core/messages";
import { inventoryAgent } from "./agents/inventory/agent.js";

const configRoom = {
    configurable: {
        thread_id: "user_1"
    }
}
const result = await inventoryAgent.invoke({
    messages: [new HumanMessage(`Tôi tên là gì nhỉ?`)]
}, configRoom);

console.log(result);
