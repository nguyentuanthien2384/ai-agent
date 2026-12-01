import { createServer } from "http";
const PROTOCOL_VERSION = '2026-07-28';
const PORT = 3000;

const ORDER_LIST = {
    DH123: {
        code: 'DH123',
        customer: 'Nguyễn Văn A',
        status: 'delivery',
        amount: 450000
    },
    DH456: {
        code: 'DH456',
        customer: 'Nguyễn Văn B',
        status: 'delivered',
        amount: 1250000
    }
}

const TOOLS = [
    {
        name: 'tra_cuu_don_hang',
        title: 'Tra cứu đơn hàng',
        description:
            'Tra cứu trạng thái và thông tin một đơn hàng theo mã đơn.' +
            'Dùng khi người dùng hỏi về tình trạng giao hàng, tiền của một đơn cụ thể.' +
            'Cần mã đơn dạng DHxxx. Không dùng để tạo hay sửa đơn.',
        inputSchema: {
            type: 'object',
            properties: {
                ma_don: {
                    type: 'string',
                    description: 'Mã đơn hàng, ví dụ DH123'
                }
            },
            required: ['ma_don']
        }
    },
    {
        name: 'dem_don_hang',
        title: 'Đếm đơn hàng',
        description:
            'Trả về tổng số đơn hàng hiện có trong hệ thống',
        inputSchema: {
            type: 'object',
            additionalProperties: false
        }
    }
]

const ok = (id, result) => {
    return {
        jsonrpc: '2.0',
        id,
        result: {
            resultType: 'complete',
            ...result
        }
    }
}

const error = (id, code, message, data) => {
    return {
        jsonrpc: '2.0',
        id,
        error: data === undefined ? { code, message } : {
            code, message, data
        }
    }
}
const handle = (msg, headers) => {
    const { id, method, params = {} } = msg;

    const meta = params._meta ?? {}

    const headerVersion = headers['mcp-protocol-version'];
    const bodyVersion = meta['io.modelcontextprotocol/protocolVersion'];

    if (!headerVersion) {
        return error(id, -32020, 'Thiếu header MCP-Protocol-Version');
    }

    if (headerVersion !== bodyVersion) {
        return error(
            id,
            -32020,
            `Header mismatch: MCP-Protocol-Version='${headerVersion}' khác body _meta='${bodyVersion}'`
        )
    }

    if (headers['mcp-method'] !== method) {
        return error(
            id,
            -32020,
            `Header mismatch: Mcp-Method='${headers['mcp-method']}' khác body method='${method}'`
        )
    }

    if (headerVersion !== PROTOCOL_VERSION) {
        return error(
            id,
            -32022,
            'Unsupported protocol version',
            {
                supported: [PROTOCOL_VERSION],
                requested: headerVersion
            }
        )
    }


    switch (method) {
        case 'server/discover':
            return ok(id, {
                supportedVersions: [PROTOCOL_VERSION],
                capabilities: { tools: {} },
                instructions: "Server tra cứu đơn hàng demo của khóa học",
                ttlMs: 3_600_000, //BẮT BUỘC: Gợi ý cache
                cacheScope: 'public', //BẮT BUỘC: proxy dùng chung được không
                _meta: {
                    'io.modelcontextprotocol/serverInfo': {
                        name: 'don-hang-server',
                        version: '1.0.0'
                    }
                }
            })

        case 'tools/list':
            return ok(id, {
                tools: TOOLS,
                ttlMs: 300_000,
                cacheScope: 'public'
            })

        case 'tools/call': {
            const { name, arguments: args = {} } = params;

            if (headers['mcp-name'] !== name) {
                return error(
                    id,
                    -32020,
                    `Header mismatch: Mcp-Name='${headers['mcp-name']}' khác body params.name='${name}'`
                )
            }

            if (name === 'dem_don_hang') {
                return ok(
                    id,
                    {
                        content: [
                            {
                                type: 'text',
                                text: `Có ${Object.keys(ORDER_LIST).length} đơn hàng`
                            }
                        ],
                        isError: false
                    }
                )
            }

            if (name === 'tra_cuu_don_hang') {
                const order = ORDER_LIST[args.ma_don];
                if (!order) {
                    return ok(
                        id,
                        {
                            content: [
                                {
                                    type: 'text',
                                    text: `Không tìm thấy đơn ${args.ma_don}`
                                }
                            ],
                            isError: true
                        }
                    )
                }

                return ok(
                    id,
                    {
                        content: [
                            {
                                type: 'text',
                                text: `Đơn ${order.code}\nKhách: ${order.customer}\n` +
                                    `Trạng thái: ${order.status}\nTiền: ${order.amount.toLocaleString('vi-VN')}đ`
                            }
                        ],
                        isError: false
                    }
                )
            }

            return error(
                id,
                -32602,
                `Không có tool nào là: '${name}'`
            )
        }

        default: {
            return error(id, -32601, 'Method not found: ' + method)
        }
    }
}
const server = createServer(async (req, res) => {
    if (req.method !== 'POST' || !req.url.startsWith('/mcp')) {
        res.writeHead(404).end();
        return;
    }

    //Chống DNS rebinding
    const origin = req.headers.origin;
    if (origin && !origin.startsWith('http://127.0.0.1') && !origin.startsWith('http://localhost')) {
        res.writeHead(403).end();
        return;
    }

    let body = '';
    for await (const chunk of req) {
        body += chunk;
    }
    let msg;
    try {
        msg = JSON.parse(body);
        // console.log(`[SERVER] nhận method: ${msg.method}`);
    } catch {
        res.writeHead(400, {
            'content-type': 'application/json'
        });
        res.end(JSON.stringify(error(null, -32700, 'Parse error')));
        return;
    }

    if (msg.id === undefined) {
        console.log(`[SERVER] notification: ${msg.method}`);
        res.writeHead(202).end();
        return;
    }

    const out = handle(msg, req.headers);

    let status = 200;
    if (out.error) {
        if (out.error.code === -32601) {
            status = 404;
        } else if (out.error.code === -32020 || out.error.code === -32022) {
            status = 400;
        }
    }

    console.log(`[SERVER] ${msg.method} => ${status}`);

    res.writeHead(status, {
        'content-type': 'application/json'
    });

    res.end(JSON.stringify(out));
})

server.listen(PORT, '127.0.0.1', () => {
    console.log(`[SERVER]: http://127.0.0.1:${PORT}/mcp`);
})