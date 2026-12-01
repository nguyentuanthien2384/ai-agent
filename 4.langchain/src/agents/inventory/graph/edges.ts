import { AgentState } from "./state.js";

export const routerFunc = (state: typeof AgentState.State) => {
    const lastMessage = state.messages.at(-1);
    if ('tool_calls' in lastMessage! && (lastMessage as any).tool_calls?.length) {
        return 'tools_branch'
    }
    return 'end_branch';
}