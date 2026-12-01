import { END, START, StateGraph } from "@langchain/langgraph";
import { AgentState } from "./graph/state.js";
import { callLlmNode } from "./graph/nodes.js";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { toolList } from "./tools/index.js";
import { routerFunc } from "./graph/edges.js";
import { SqliteSaver } from "@langchain/langgraph-checkpoint-sqlite";
import { RedisSaver } from "@langchain/langgraph-checkpoint-redis";

// const sqliteCheckpointer = SqliteSaver.fromConnString(process.cwd() + "/src/data/conversation_history.sqlite");

const redisCheckpointer = await RedisSaver.fromUrl(process.env.REDIS_URL as string);

const workflow = new StateGraph(AgentState)
    .addNode("llm_logic", callLlmNode)
    .addNode("tools_execute", new ToolNode(toolList))
    .addEdge(START, "llm_logic")
    .addConditionalEdges("llm_logic", routerFunc, {
        tools_branch: "tools_execute",
        end_branch: END
    })
    .addEdge("tools_execute", "llm_logic");

export const inventoryAgent = workflow.compile({ checkpointer: redisCheckpointer });    