import { toNodeHandler } from "@modelcontextprotocol/node";
import { acceptedContent, createMcpHandler, inputRequired, McpServer } from "@modelcontextprotocol/server";
import { createServer } from "node:http";
import z from "zod";

const dateSchema = z.object({
    date: z.string()
});
const seatsSchema = z.object({
    seats: z.number()
});

const buildServer = (): McpServer => {
    const server = new McpServer({
        name: 'booking',
        version: '1.0.0'
    });

    server.registerTool(
        'book_table',
        {
            description: 'Đặt bàn ăn. Hỏi ngày và số lượng nếu chưa có. Tool sẽ tự hỏi người dùng ngày nào và số lượng',
            inputSchema: z.object({
                // seats: z.number()
            })
        },
        async ({ }, ctx) => {

            const answer1 = acceptedContent(ctx.mcpReq.inputResponses, 'when', dateSchema);
            const answer2 = acceptedContent(ctx.mcpReq.inputResponses, 'seats', seatsSchema);

            if (!answer1 || !answer2) {
                return inputRequired({
                    inputRequests: {
                        when: inputRequired.elicit({
                            message: 'Bạn đặt ngày nào?',
                            requestedSchema: dateSchema
                        }),
                        seats: inputRequired.elicit({
                            message: 'Bạn đi bao nhiêu người?',
                            requestedSchema: seatsSchema
                        })
                    }
                })
            }

            // if (!answer2) {
            //     return inputRequired({
            //         inputRequests: {
            //             seats: inputRequired.elicit({
            //                 message: 'Bạn đi bao nhiêu người?',
            //                 requestedSchema: seatsSchema
            //             })
            //         }
            //     })
            // }

            return {
                content: [{ type: 'text', text: `Đã đặt ${answer2.seats} cho ngày: ${answer1.date}` }]
            }
        }
    )

    return server;
}

const handler = createMcpHandler(() => buildServer());
const PORT = 3400;

createServer(toNodeHandler(handler)).listen(PORT, () => {
    console.log(`Booking server running: ${PORT}`);
})

//Lần 1:
// acceptedContent -> undefined
// Trả về inputRequired, kèm theo câu hỏi

//Lần 2: 
//acceptedContent -> {date: 'ngay'}
//Trả về kết quả thật
