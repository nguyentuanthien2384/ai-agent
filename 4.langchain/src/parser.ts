import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import z from "zod";
import { JsonOutputParser, StructuredOutputParser } from "@langchain/core/output_parsers";

const run = async () => {
    const model = new ChatOpenAI({
        model: "glm-4.5-flash",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
        temperature: 0.7
    });

    const schema = z.object({
        customerName: z.string().describe("Họ và tên khách hàng, viết hoa chữ cái đầu"),
        phoneNumber: z.string().nullable().describe("Số điện thoại liên hệ của khách hàng. Nếu không có trả về null"),
        interestedProduct: z.string().describe("Tên sản phẩm hoặc dịch vụ khách hàng đang quan tâm. Viết hoa chữ cái đầu, tên sản phẩm được làm nổi bật"),
        urgencyLevel: z.enum(['Cao', "Trung bình", "Thấp"]).describe("Mức độ ưu tiên của khách hàng dựa trên văn phong câu chat")
    });

    const jsonParser = StructuredOutputParser.fromZodSchema(schema);

    const promptTemplate = ChatPromptTemplate.fromMessages([
        [
            'system',
            "Bạn là AI chuyên trích xuất thông tin khách hàng từ đoạn chat thô. \n {format_output}"
        ],
        [
            "human",
            "Nội dung chat của khách: {raw_chat}"
        ]
    ]);

    const chain = promptTemplate.pipe(model).pipe(jsonParser);

    try {
        const data = await chain.invoke({
            raw_chat: `Chào shop, mình tên là tạ hoàng an. Mình đang cần tư vấn gấp gói phần mềm CRM cho công ty. Điện thoại mình là 0388875169`,
            format_output: jsonParser.getFormatInstructions()
        });
        console.log(data);
    } catch (error) {
        console.log(error);

    }
}

run();