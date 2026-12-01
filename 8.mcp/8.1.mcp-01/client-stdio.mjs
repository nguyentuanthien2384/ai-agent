import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

const PROTOCOL_VERSION = '2026-07-28';

const CLIENT_INFO = {
    name: 'client-unicode',
    version: '1.0.0'
}

const child = spawn('node', ['server-stdio.mjs'], {
    stdio: ['pipe', 'pipe', 'inherit'] //[stdin, stdout, stderr]
});

const pending = new Map();

const rl = createInterface({ input: child.stdout });

let nextId = 1;

rl.on('line', (line) => {
    const text = line.trim();
    if (!text) {
        return;
    }
    let msg;
    try {
        msg = JSON.parse(text);
    } catch {
        console.error('[CLIENT] dòng không JSON:', text);
        return;
    }

    if (msg.id === undefined) {
        console.log(`[Notification]: ${msg.method}`);
        return;
    }

    const waiter = pending.get(msg.id);
    if (!waiter) {
        return;
    }
    pending.delete(msg.id);

    if (msg.error) {
        const e = new Error(msg.error.message);
        e.code = msg.error.code;
        e.data = msg.error.data;
        waiter.reject(e);
    } else {
        waiter.resolve(msg.result);
    }
})

const call = (method, params = {}) => {
    const id = nextId++;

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


    return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject })
        child.stdin.write(JSON.stringify(body) + '\n');
        setTimeout(() => {
            if (pending.delete(id)) {
                reject(new Error(`Timeout request id = ${id}`))
            }
        }, 10_000)
    })
}

const [a, b, c] = await Promise.all([
    call('tools/call', { name: 'tra_cuu_don_hang', arguments: { ma_don: 'DH123' } }),
    call('tools/call', { name: 'tra_cuu_don_hang', arguments: { ma_don: 'DH456' } }),
    call('tools/list'),
])

console.log(a);
console.log(b);
console.log(c);
child.stdin.end();