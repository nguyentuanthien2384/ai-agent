import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import z from "zod";

const NOTES = ['Gọi khách hàng A', 'Chốt đơn SP001'];

const buildServer = (): McpServer => {
    const server = new McpServer({
        name: 'nodes',
        version: '1.0.0'
    });
    server.registerTool(
        'list_notes',
        {
            description: 'Liệt kê các ghi chú công việc',
            inputSchema: z.object({})
        },
        async () => {
            return {
                content: [{ type: 'text', text: NOTES.join(' | ') }]
            }
        }
    )
    return server;
}

await serveStdio(() => buildServer());