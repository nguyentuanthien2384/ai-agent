import { BaseMessage } from "@langchain/core/messages";
import { Annotation } from "@langchain/langgraph";

export const AgentState = Annotation.Root({
    messages: Annotation<BaseMessage[]>({
        reducer: (oldMessages, newMessages) => oldMessages.concat(newMessages),
        default: () => []
    })
})