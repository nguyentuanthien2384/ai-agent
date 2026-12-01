import "dotenv/config";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import { RunnableSequence } from "@langchain/core/runnables";
import { createRetrieverTool } from "@langchain/classic/tools/retriever";
import { BaseMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import z from "zod";

const run = async () => {
    const embedder = new OpenAIEmbeddings({
        model: "text-embedding-3-small",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
    });

    const vectorStores = await Chroma.fromExistingCollection(embedder, {
        collectionName: 'hr-policies-2026'
    });

    const retriever = vectorStores.asRetriever({ k: 1 });

    // const hrTool = createRetrieverTool(retriever, {
    //     name: "search_hr_policy",
    //     "description": "Chỉ sử dụng công cụ này khi người dùng hỏi về quy chế. công ty, chính sách lương thưởng, chế độ thử việc hoặc bảo hiểm xã hội"
    // });
    const hrTool = tool(async ({ query }) => {
        const docs = await retriever.invoke(query);
        return docs.map(doc => doc.pageContent).join("\n")
    }, {
        name: "search_hr_policy",
        description: "Chỉ sử dụng công cụ này khi người dùng hỏi về quy chế. công ty, chính sách lương thưởng, chế độ thử việc hoặc bảo hiểm xã hội",
        schema: z.object({
            query: z.string().describe("Từ khóa ngữ nghĩa tối ưu để đi tìm kiếm trong tài liệu")
        })
    })

    const model = new ChatOpenAI({
        model: "glm-4.5-flash",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
        temperature: 0.7
    });

    const modelWithTools = model.bindTools([hrTool]);

    const messages: BaseMessage[] = [
        new HumanMessage("Chào shop, em mới vào thử việc thì thu nhập tính thế nào?")
    ];

    const response = await modelWithTools.invoke(messages);

    if (response.tool_calls && response.tool_calls.length) {
        messages.push(response);
        const firstCall = response.tool_calls[0];
        if (!firstCall || !firstCall.id) {
            return;
        }
        const data = await hrTool.invoke(firstCall);

        messages.push(new ToolMessage({
            tool_call_id: firstCall?.id,
            name: firstCall?.name,
            content: data.content
        }));

        const finalResponse = await modelWithTools.invoke(messages);
        console.log(finalResponse.content);
    }

}

run();