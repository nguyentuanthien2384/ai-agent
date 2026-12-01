import OpenAI from 'openai';
import "dotenv/config";
import prompt from "prompt-async";
import { ChromaClient } from "chromadb";
import { OpenAIEmbeddingFunction } from "@chroma-core/openai";
import { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources';
const client = new OpenAI({
    apiKey: process.env['OPENAI_API_KEY'], // This is the default and can be omitted
    baseURL: "https://platform.beeknoee.com/v1"
});

const embedder = new OpenAIEmbeddingFunction({
    apiKey: process.env['OPENAI_API_KEY'] as string,
    modelName: "openai/text-embedding-3-small",
    apiBase: "https://platform.beeknoee.com/v1"
});

const chromaClient = new ChromaClient();

const searchVectorStore = async (userQuery: string) => {
    const collection = await chromaClient.getCollection({
        name: "company_policy",
        embeddingFunction: embedder
    });
    const queryResults = await collection.query({
        queryTexts: [userQuery],
        nResults: 2
    });
    const resultText = queryResults.documents[0]?.join("\n---\n");
    return resultText;
};

const initData = async () => {
    const document = `Chính sách lương 2026: Nhân viên chính sau khi thử việc 2 tháng sẽ được 100% lương và đóng bảo hiểm. Nhân viên thử việc sẽ được hướng 80% lương và không được đóng bảo hiểm`;
    const chunks = [document];
    const ids = ['doc_policy_02'];
    const collection = await chromaClient.getOrCreateCollection({
        name: "company_policy",
        embeddingFunction: embedder
    });
    await collection.add({
        ids,
        documents: chunks
    });
    console.log('Đã nạp dữ liệu');
}

const ragTools: ChatCompletionTool[] = [
    {
        type: "function",
        function: {
            name: "searchInternalKnowledgeBase",
            description: "Chỉ dùng công cụ này khi câu hỏi người dùng liên quan đến quy định, chính sách, bảo hiểm, thưởng phạt hoặc các văn bản hướng dẫn nội bộ của công ty",
            parameters: {
                type: "object",
                properties: {
                    semanticQuery: {
                        type: "string",
                        description: "Từ khóa hoặc câu hỏi chứa ý định cốt lõi cần tra cứu (Ví dụ: chính sách thai sản, quy định gửi xe)"
                    }
                },
                required: ['semanticQuery']
            }
        }
    }
]


const getCompleted = async (input: string) => {
    const messages: ChatCompletionMessageParam[] = [
        {
            role: "system",
            content: "Bạn là trợ lý AI đại diện cho phòng nhân sự của công ty. Bạn bắt buộc phải dùng công cụ được cấp để kiểm tra tài liệu trước khi đưa ra câu trả lời"
        },
        {
            role: "user",
            content: input
        }
    ]
    const response = await client.chat.completions.create({
        model: "glm-4.5-flash",
        messages,
        tools: ragTools
    });

    const responseMessage = response.choices[0]?.message;

    if (responseMessage?.tool_calls) {
        messages.push(responseMessage);

        for (const toolCall of responseMessage?.tool_calls) {

            if (toolCall.type === "function") {
                const name = toolCall.function.name;
                const args = JSON.parse(toolCall.function.arguments);

                if (name === "searchInternalKnowledgeBase") {
                    const contextDocs = await searchVectorStore(args.semanticQuery);
                    messages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        content: contextDocs!
                    });
                    const response = await client.chat.completions.create({
                        model: "glm-4.5-flash",
                        messages,
                    });
                    console.log(response.choices[0]?.message);
                }

            }

        }
    } else {
        console.log(responseMessage);
    }
}

const run = async () => {
    prompt.start();
    let isRunning = true;
    try {
        while (isRunning) {
            const { input } = await prompt.get("input")

            if (input === "exit") {
                isRunning = false
            } else {
                //Gọi sdk
                await getCompleted(input);
            }
        }
    } catch (error) {
        console.log(error);
        isRunning = false;
    }

}
// initData();
// run();

const collection = await chromaClient.getCollection({
    name: "company_policy",
    embeddingFunction: embedder
});
const result = await collection.get();
console.log(result);


