import OpenAI from 'openai';
import "dotenv/config";
import prompt from "prompt-async";
import { ChatCompletionMessageParam } from 'openai/resources';
const client = new OpenAI({
    apiKey: process.env['OPENAI_API_KEY'], // This is the default and can be omitted
    baseURL: "https://platform.beeknoee.com/v1"
});


const messages: ChatCompletionMessageParam[] = [
    {
        role: 'system',
        content: "Bạn là AI Agent tên là Tùng, nhân viên chăm sóc khách hàng tại Unicode Academy. Bạn chỉ được phép trả lời các câu hỏi về các khóa học lập trình. Nếu các vấn đề khác hãy từ chối"
    }
]

const getCompleted = async (messages: ChatCompletionMessageParam[]) => {
    const response = await client.chat.completions.create({
        model: "glm-4.5-flash",
        messages
    });
    console.log(response.choices[0]);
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
                messages.push({
                    role: "user",
                    content: input
                })
                //Gọi sdk
                await getCompleted(messages);
            }
        }
    } catch (error) {
        console.log(error);
    }

}
run();