import OpenAI from 'openai';
import "dotenv/config";
import prompt from "prompt-async";
import { ChromaClient } from "chromadb";
import { OpenAIEmbeddingFunction } from "@chroma-core/openai";
import { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources';
import fs from "fs";
import { PDFParse } from "pdf-parse";
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { pdf } from "pdf-to-img";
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
        name: "company_bussiness_report",
        embeddingFunction: embedder
    });
    const queryResults = await collection.query({
        queryTexts: [userQuery],
        nResults: 2
    });
    const resultText = queryResults.documents[0]?.join("\n---\n");
    return resultText;
};


const ragTools: ChatCompletionTool[] = [
    {
        type: "function",
        function: {
            name: "searchInternalKnowledgeBase",
            description: "Chỉ dùng công cụ này khi câu hỏi người dùng liên quan đến kết quả kinh doanh, báo cáo doanh thu, tình hình như sự",
            parameters: {
                type: "object",
                properties: {
                    semanticQuery: {
                        type: "string",
                        description: "Từ khóa hoặc câu hỏi chứa ý định cốt lõi cần tra cứu (Ví dụ: doanh thu lớn nhất, khách hàng nào,...)"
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
            content: "Bạn là trợ lý AI đại diện cho phòng kinh doanh của công ty. Bạn bắt buộc phải dùng công cụ được cấp để kiểm tra kết quả, báo cáo kinh doanh trước khi đưa ra câu trả lời"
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

const processScannedPdf = async (pdfPath: string) => {
    const document = await pdf(`${import.meta.dirname}${pdfPath}`);
    let outputImageString = '';
    for await (const image of document) {
        const base64String = image.toBase64();

        const response = await client.chat.completions.create({
            model: "bee/gpt-5.6-luna",
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: "Hãy đọc bức ảnh chụp trang tài liệu này. Chuyển toàn bộ chữ, số, bảng biểu bạn nhìn thấy thành văn bản dạng Markdown sạch sẽ. Không tự tóm tắt, không thêm bình luận"
                        },
                        {
                            type: "image_url",
                            image_url: {
                                url: `data:image/jpeg;base64,${base64String}`
                            }
                        }
                    ]
                }
            ]
        })
        outputImageString += response.choices[0]?.message.content;
    }

    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 50
    });

    const textChunks = await splitter.splitText(outputImageString);

    const collection = await chromaClient.getOrCreateCollection({
        name: "company_bussiness_report",
        embeddingFunction: embedder
    });

    const chunkIds = textChunks.map((_, index) => `pdf_scan_${index}`);

    await collection.add({
        ids: chunkIds,
        documents: textChunks
    });

    console.log('Thêm thành công');
}

// processScannedPdf(`/documents/bao_cao_kinh_doanh.pdf`);

// const processPdfToVector = async (pdfPath: string) => {
//     const parser = new PDFParse({ data: fs.readFileSync(import.meta.dirname + pdfPath) });
//     const result = await parser.getText();


//     const splitter = new RecursiveCharacterTextSplitter({
//         chunkSize: 500,
//         chunkOverlap: 50
//     });

//     const textChunks = await splitter.splitText(result.text);

//     const collection = await chromaClient.getOrCreateCollection({
//         name: "company_policy2",
//         embeddingFunction: embedder
//     });
//     const chunkIds = textChunks.map((_, index) => `pdf_chunk_${index}`);

//     await collection.add({
//         ids: chunkIds,
//         documents: textChunks
//     });

//     console.log('Thêm thành công');

// }

// processPdfToVector("/documents/chinh_sach_cong_ty.pdf")

// initData();
run();



// const collection = await chromaClient.getCollection({
//     name: "company_bussiness_report",
//     embeddingFunction: embedder
// });
// const result = await collection.get();
// console.log(result);


