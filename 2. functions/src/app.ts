import OpenAI from 'openai';
import "dotenv/config";
import prompt from "prompt-async";
import { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources';
const client = new OpenAI({
    apiKey: process.env['OPENAI_API_KEY'], // This is the default and can be omitted
    baseURL: "https://platform.beeknoee.com/v1"
});

//Data
const mockUserDatabase = [
    {
        id: "USER_01", name: "Nguyễn Văn Nam", level: "VIP", balance: 500000
    },
    {
        id: "USER_02", name: "Trần Thị Lan Anh", level: "Standard", balance: 120000
    }
]

//Backend function
const queryCustomerProfile = (userId: string) => {
    if (!userId.startsWith('USER_')) {
        throw new Error("Mã định danh không hợp lệ. Bắt buộc phải bằng tiền tố 'USER_' (Ví dụ: USER_01)");
    }
    const profile = mockUserDatabase.find(user => user.id === userId);
    if (!profile) {
        return JSON.stringify({ error: "Không tìm thấy thông tin khách hàng trên hệ thống" })
    }
    return JSON.stringify(profile);
}

//Tool
const agentTools: ChatCompletionTool[] = [
    {
        type: "function",
        function: {
            name: "queryCustomerProfile",
            description: "Tra cứu thông tin hồ sơ khách hàng, hạng thành viên và số dư tài khoản khả dụng từ hệ thống CRM doanh nghiệp",
            parameters: {
                type: "object",
                properties: {
                    userId: {
                        type: "string",
                        description: "Mã định danh duy nhất của khách hàng, bắt đầu bằng tiền tố USER_ (Ví dụ: USER_01)"
                    }
                },
                required: ["userId"]
            }
        }
    }
]



const getCompleted = async (input: string) => {
    const messages: ChatCompletionMessageParam[] = [
        {
            role: "system",
            content: "Bạn là AI Agent đại diện cho bộ phận quản lý khách hàng CRM. Hãy dùng công cụ được cấp để tra cứu thông tin chính xác. Nếu gặp lỗi hệ thống, hãy đọc kỹ thông báo lỗi để tự sửa tham số và thử lại"
        },
        {
            role: "user",
            content: input
        }
    ]
    const response = await client.chat.completions.create({
        model: "glm-4.5-flash",
        messages,
        tools: agentTools
    });
    const responseMessage = response.choices[0]?.message;
    if (responseMessage?.tool_calls) {
        messages.push(responseMessage);
        for (const toolCall of responseMessage?.tool_calls) {
            if (toolCall.type === "function") {
                const name = toolCall.function.name;
                const { userId } = JSON.parse(toolCall.function.arguments);

                if (name === "queryCustomerProfile") {
                    let toolOutput;
                    try {
                        toolOutput = queryCustomerProfile(userId);
                    } catch (error) {
                        const err = error as Error;
                        toolOutput = JSON.stringify({
                            status: "error",
                            error_type: "INVALID_PARAMETER",
                            message: err.message,
                            content: toolOutput
                        })
                    }

                    messages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        content: toolOutput
                    });

                    //Gọi lại AI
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
run();