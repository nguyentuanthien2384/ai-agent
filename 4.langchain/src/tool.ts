import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { tool } from "@langchain/core/tools";
import z from "zod";
import { BaseMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
const run = async () => {
    const model = new ChatOpenAI({
        model: "glm-4.5-flash",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
        temperature: 0.7
    });
    const calcShippingTool = tool(
        async ({ city, weightKg }) => {
            const baseFee = city === "Hà Nội" ? 30000 : 50000;
            const totalFee = baseFee + (weightKg * 5000)
            return JSON.stringify({ shippingFee: totalFee, currency: 'VND' })
        },
        {
            name: "calc_shipping_tool",
            description: "Dùng để tính toán phí vận chuyển đơn hàng dựa vào thành phố và trọng lượng",
            schema: z.object({
                city: z.string().describe("Tên thành phố nhận hàng"),
                weightKg: z.number().describe("Trọng lượng của gói hàng, tính theo kg")
            })

        });

    const toolList = [calcShippingTool];

    const modelWithTools = model.bindTools(toolList);

    const messages: BaseMessage[] = [
        // {
        //     role: "human",
        //     content: "Tính phí vận chuyển cục tạ nặng 5kg về Hà Nội"
        // }
        new HumanMessage("Tính phí vận chuyển cục tạ nặng 5kg về Hà Nội")
    ]

    const response = await modelWithTools.invoke(messages);

    if (response.tool_calls && response.tool_calls.length) {

        messages.push(response);

        const firstCall = response.tool_calls[0];
        if (!firstCall || !firstCall.id) {
            return;
        }
        const backendResult = await calcShippingTool.invoke(firstCall?.args as { city: string, weightKg: number });

        messages.push(new ToolMessage({
            tool_call_id: firstCall?.id,
            name: firstCall?.name,
            content: backendResult
        }));

        const finalResponse = await modelWithTools.invoke(messages);
        console.log(finalResponse.content);

    }

}

run();