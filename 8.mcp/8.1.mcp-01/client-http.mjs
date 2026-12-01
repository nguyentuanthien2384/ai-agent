const ENDPOINT = 'http://127.0.0.1:3000/mcp';
const PROTOCOL_VERSION = '2026-07-28';
const CLIENT_INFO = {
    name: 'client-unicode',
    version: '1.0.0'
}

let nextId = 1;

const call = async (method, params = {}) => {
    const id = nextId++;

    //Định dạng JSON-RPC 2.0: jsonrpc + id + method + params
    const body = {
        jsonrpc: '2.0',
        id,
        method,
        params: {
            ...params,
            _meta: {
                "io.modelcontextprotocol/protocolVersion": PROTOCOL_VERSION,
                "io.modelcontextprotocol/clientInfo": CLIENT_INFO,
                "io.modelcontextprotocol/clientCapabilities": {}
            }
        }
    };

    const headers = {
        "content-type": "application/json",
        "MCP-Protocol-Version": PROTOCOL_VERSION,
        accept: "application/json, text/event-stream",
        "Mcp-Method": method,
    }

    const name = params.name ?? params.uri;

    if (name) {
        headers['Mcp-Name'] = name;
        //tools/call
        //resources/read
        //prompts/get
    }

    const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
    });

    const contentType = res.headers.get('content-type') ?? '';
    if (contentType.includes('text/event-stream')) {
        return await readSse(res);
    }

    const json = await res.json();

    if (json.error) {
        const e = new Error(json.error.message);
        e.code = json.error.code;
        e.data = json.error.data;
        throw e;
    }

    return json.result ?? json.error;

}

const readSse = async (res) => {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
        const { done, value } = await reader.read();
        if (done) {
            break;
        }
        buf += decoder.decode(value, {
            stream: true
        });

        let idx;
        while ((idx = buf.indexOf('\n\n')) !== -1) {
            const block = buf.slice(0, idx);
            buf = buf.slice(idx + 2);

            const data = block.split('\n')
                .filter((l) => l.startsWith('data:'))
                .map(l => l.slice(5).trim())
                .join('');

            if (!data) {
                continue;
            }

            const msg = JSON.parse(data);
            if (!msg.id) {
                console.log('[Notification]', msg.method);
                continue;
            }
            if (msg.error) {
                throw new Error(msg.error.message);
            }
            return msg.result;
        }
    }
    throw new Error("Stream kết thúc, không có Response");
}

// const info = await call('server/discover');
// console.log(`Server: `, info._meta?.['io.modelcontextprotocol/serverInfo']);
// console.log('Version: ', info.supportedVersions);
// console.log('Cache:', info.ttlMs, 'ms, ', info.cacheScope);

// const { tools } = await call('tools/list');
// for (const tool of tools) {
//     console.log(tool.name);
// }

// const result = await call('tools/call', {
//     name: 'tra_cuu_don_hang',
//     arguments: {
//         ma_don: 'DH123'
//     }
// })
// console.log(result);

// const result = await call('tools/call', {
//     name: 'tra_cuu_don_hang',
//     arguments: {
//         ma_don: 'DH999'
//     }
// })
// console.log(result);

const result = await call('tools/call', {
    name: 'tra_cuu_don_hang1',
    arguments: {
        ma_don: 'DH999'
    }
})
console.log(result);

