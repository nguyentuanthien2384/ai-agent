import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";

const runPromptDemo = async () => {
    const model = new ChatOpenAI({
        model: "glm-4.5-flash",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
        temperature: 0.7
    });

    const promptTemplate = ChatPromptTemplate.fromMessages([
        [
            "system",
            "Bạn là trợ lý AI chuyên nghiệp thuộc phòng ban {department} của công ty. Hãy trả lời khách hàng bằng văn phong {tone}."
        ],
        [
            "human",
            "Xin chào, tôi tên là {customerName}. Tôi có câu hỏi: {question}"
        ]
    ]);

    const dynamicInput = {
        department: "Chăm sóc khách hàng hệ thống CRM",
        tone: "Lịch sự, ngắn gọn và kèm từ 'Dạ' ở đầu câu",
        customerName: 'Hoàng An',
        question: "Làm thế nào để nâng cấp tài khoản lên thành viên VIP?"
    };

    const formattedMessages = await promptTemplate.formatMessages(dynamicInput);

    console.log(formattedMessages);


    // const response = await model.invoke(formattedMessages);

    // console.log(response.content);
}

runPromptDemo();