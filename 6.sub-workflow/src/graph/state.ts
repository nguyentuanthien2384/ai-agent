import { BaseMessage } from "@langchain/core/messages";
import { Annotation } from "@langchain/langgraph";

export const GlobalState = Annotation.Root({
    task: Annotation<string>(),

    researchData: Annotation<string>({
        reducer: (oldData, newData) => newData,
        default: () => ""
    }),

    draftContent: Annotation<string>({
        reducer: (oldData, newData) => newData,
        default: () => ""
    }),

    nextAgent: Annotation<string>(),

    messages: Annotation<BaseMessage[]>({
        reducer: (oldMessages, newMessages) => oldMessages.concat(newMessages),
        default: () => []
    }),

    sourceCode: Annotation<string>({
        reducer: (oldData, newData) => newData,
        default: () => ""
    }),

    emailStatus: Annotation<string>({
        reducer: (oldData, newData) => newData,
        default: () => ""
    }),
});