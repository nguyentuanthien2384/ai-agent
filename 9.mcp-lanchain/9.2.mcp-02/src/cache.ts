import { MCPAdapter } from "@langchain/mcp-adapters";

const adapter = new MCPAdapter({
    servers: {
        shop: {
            url: 'http://localhost:3400/mcp',
            defaultToolTimeout: 10_000
        },
        slow: { url: 'http://localhost:3500/mcp' }
    },
    // defaultToolTimeout: 30_000
});

try {
    const first = await adapter.listTools();
    const second = await adapter.listTools([], { cacheMode: 'refresh' });
    console.log(`Lần 1: `, first.length);
    console.log(`Lần 2: `, second.length);
    console.log(first[0] === second[0]);

} finally {
    await adapter.close();
}

/*
Cache mode
- use -> Dùng bản cache còn hợp lệ, không thì gọi server 
- refresh -> Hỏi server, cập nhật lại cache
- bypass -> Hỏi server, không đọc cũng không ghi nhớ cache

Lưu ý: hợp lệ thông qua ttlMs
*/