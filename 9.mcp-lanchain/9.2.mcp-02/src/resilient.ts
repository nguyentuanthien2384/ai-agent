import { MCPAdapter } from "@langchain/mcp-adapters";

const servers = {
    shop: { url: 'http://localhost:3400/mcp' },
    dead: { url: 'http://localhost:9999/mcp' }
};

const adapter = new MCPAdapter({ servers, onConnectionError: 'ignore' });

try {
    const tools = await adapter.listTools();
    console.log(tools);

} catch (error) {
    console.log(error);
} finally {
    await adapter.close();
}

/*
Hỏng do xác thực: Được thử lại ở lần khá phá tiếp theo
Hỏng không phải do xác thực: Không được thử lại ở lần khám phá tiếp theo. Giải pháp: Gọi close() -> Tạo adapter mới
*/