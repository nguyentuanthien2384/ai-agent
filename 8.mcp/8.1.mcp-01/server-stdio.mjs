/*
Không chạy trực tiếp file này. Client sẽ spawn file server
Quy tắc:
- stdout => Chỉ chứa message MCP, mỗi message một dòng JSON
- stderr => Mọi thứ còn lại (log, debug)
console.log() ghi stdout => Sẽ phá giáo thức. Luôn dùng console.error để log
*/

import { createInterface } from "readline";

const PROTOCOL_VERSION = '2026-07-28';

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

const handle = (msg) => {
    const { id, method, params = {} } = msg;

    const meta = params._meta ?? {}

    const version = meta['io.modelcontextprotocol/protocolVersion'];

    if (version !== PROTOCOL_VERSION) {
        return error(
            id,
            -32022,
            'Unsupported protocol version',
            {
                supported: [PROTOCOL_VERSION],
                requested: version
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

const rl = createInterface({ input: process.stdin });

rl.on('line', (line) => {

    const text = line.trim();

    if (!text) {
        return;
    }
    console.error(`[SERVER] nhận:`, text.slice(0, 80))

    let msg;
    try {
        msg = JSON.parse(text);
    } catch {
        process.stdout.write(JSON.stringify(error(null, -32700, 'Parse error')) + '\n');
        return;
    }

    if (msg.id === undefined) {
        return;
    }

    const out = handle(msg);

    process.stdout.write(JSON.stringify(out) + '\n');
});

console.error(`[SERVER] stdio sẵn sàng`);
