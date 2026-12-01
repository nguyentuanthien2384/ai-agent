import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";

const runLcelChain = async () => {
    const model = new ChatOpenAI({
        model: "glm-4.5-flash",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
        temperature: 0.7
    });
    const promptTemplate = ChatPromptTemplate.fromMessages([
        [
            'system',
            "Bạn là một chuyên gia Marketing chuyên viết slogan ngắn gọn. Hãy tạo 3 câu khẩu hiệu dựa trên từ khóa được cung cấp"
        ],
        [
            "human",
            "Từ khóa sản phẩm: {productKeyword}"
        ]
    ]);

    const outputParser = new StringOutputParser();

    const marketingChain = promptTemplate.pipe(model).pipe(outputParser);

    const result = await marketingChain.invoke({
        productKeyword: "Cà phê máy đóng chai mang đi siêu tốc"
    });

    console.log(result);

}

runLcelChain();