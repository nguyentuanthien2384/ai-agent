import { tool } from "@langchain/core/tools";
import z from "zod";

export const sendMailTool = tool(
    async ({ to, subject }) => {
        console.log(`[Mailer SMTP]: Đang gửi email báo cáo tới: ${to} với subject: ${subject}`);
        return JSON.stringify({
            status: "success",
            message: "Email sent success"
        })
    },
    {
        name: "send_email",
        description: "Gửi email báo cáo sản phẩm hoàn chỉnh cho quản lý",
        schema: z.object({
            to: z.string().email(),
            subject: z.string(),
        })
    }
)