import { SystemMessage } from "@langchain/core/messages";
import { AgentState } from "./state.js";
import { modelWithTools } from "../tools/index.js";

export const callLlmNode = async (state: typeof AgentState.State) => {
    const fullContext = [
        new SystemMessage("Bạn là AI quản lý kho hàng. Chỉ dùng tool này để kiểm kho. Trả lời ngắn gọn"),
        ...state.messages
    ];

    const response = await modelWithTools.invoke(fullContext);

    return {
        messages: [response]
    }
}