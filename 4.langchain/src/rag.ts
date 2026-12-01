import "dotenv/config";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import { RunnableSequence } from "@langchain/core/runnables";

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

    const model = new ChatOpenAI({
        model: "glm-4.5-flash",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
        temperature: 0.7
    });

    const ragPrompt = ChatPromptTemplate.fromMessages([
        [
            "system",
            `Bạn là một AI Agent đại diện cho phòng nhân sự của doanh nghiệp
             Hãy trả lời câu hỏi của người dùng một cách chính xác dựa vào tên tài liệu được cung cấp dưới đây. Nếu tài liệu không chứa câu trả lời, hãy báo rằng 'Tôi không tìm thấy thông tin này trong tài liệu hướng dẫn nội bộ' và tuyệt đối không tự bịa ra thông tin
             ---- TÀI LIỆU NỘI BỘ ----
             {context}`
        ],
        [
            "human",
            "{question}"
        ]
    ]);

    const ragChain = RunnableSequence.from([
        {
            context: async (input) => {
                const data = await retriever.invoke(input.question);

                return data.map(doc => doc.pageContent).join("\n");
            },
            question: (input) => input.question
        },
        ragPrompt,
        model,
        new StringOutputParser()
    ]);

    try {
        const result = await ragChain.invoke({
            question: "Em xin nghỉ ốm 1 ngày, phải báo trước không?"
        })
        console.log(result);

    } catch (error) {
        console.log(error);

    }
}

run();