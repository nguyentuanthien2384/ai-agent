import { Client, SdkError, SdkErrorCode, StreamableHTTPClientTransport, type DiscoverResult, type PriorDiscovery } from "@modelcontextprotocol/client";
import { SERVER_URL, createWire } from "./wire.js";

const wire = createWire();

const transport = () => new StreamableHTTPClientTransport(SERVER_URL, {
    fetch: wire.fetchWithLog
});

type Entry = { verdict: PriorDiscovery; storedAt: number };

const verdict = new Map<string, Entry>();

const HORIZON_MS = 24 * 60 * 60 * 1000;

const isFresh = (entry: Entry): boolean => Date.now() - entry.storedAt < HORIZON_MS;

const connectCached = async (key: string): Promise<Client> => {
    const entry = verdict.get(key);

    const prior = entry && isFresh(entry) ? entry.verdict : undefined;

    const client = new Client({
        name: 'cached-worker',
        version: '1.0.0'
    }, {
        versionNegotiation: {
            mode: 'auto'
        }
    });
    await client.connect(transport(), { prior: prior! });

    if (!prior) {
        const discover = client.getDiscoverResult();

        verdict.set(key, {
            verdict: discover ? {
                kind: 'modern',
                discover
            } : {
                kind: 'legacy',
            },
            storedAt: Date.now()
        })
    }

    return client;
}

// const first = await connectCached('catalog');
// console.log(wire.log);

// const second = await connectCached('catalog');
// console.log(wire.log);

// verdict.get('catalog')!.storedAt -= HORIZON_MS + 1;
// await connectCached('catalog');
// console.log(wire.log);

// const bootstrap = new Client({
//     name: 'bootstrap',
//     version: '1.0.0'
// }, {
//     versionNegotiation: {
//         mode: 'auto'
//     }
// })
// await bootstrap.connect(transport());
// const discover = bootstrap.getDiscoverResult() as DiscoverResult;

// const stale: DiscoverResult = {
//     ...discover,
//     supportedVersions: ['2025-06-18']
// };

// const late = new Client({
//     name: 'worker-late',
//     version: '1.0.0'
// }, {
//     versionNegotiation: {
//         mode: 'auto'
//     }
// })

// try {
//     await late.connect(transport(), {
//         prior: {
//             kind: 'modern',
//             discover: stale
//         }
//     })
// } catch (error) {
//     if (!(error instanceof SdkError) || error.code !== SdkErrorCode.EraNegotiationFailed) {
//         throw error
//     }
//     await late.connect(transport());
//     console.log('Kết nối thành công');
// }

// const pinned = new Client({
//     name: 'worker-legacy',
//     version: '1.0.0'
// }, {
//     versionNegotiation: {
//         mode: 'auto'
//     }
// })
// await pinned.connect(transport(), {
//     prior: {
//         kind: 'legacy'
//     }
// });

// console.log(`era: ${pinned.getProtocolEra()}`);
// console.log(`method: ${wire.log.methods}`);
// console.log(`probes: ${wire.log.probes}`);

// const result = await pinned.callTool({
//     name: 'lookup_product',
//     arguments: {
//         productId: 'SP002'
//     }
// });
// console.log(result.content);

//CLIENT: 2026
//SERVER: 2025
const rolledBack: typeof fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    const isModernHeader = headers.has('Mcp-Method');

    if (isModernHeader) {
        return new Response(JSON.stringify({
            jsonrpc: '2.0',
            error: { code: -32601, message: 'Method not found' },
            id: null
        }), {
            status: 404, headers: {
                'content-type': 'application/json'
            }
        });
    }

    return wire.fetchWithLog(input, init);
}

const bootstrap = new Client({
    name: 'bootstrap',
    version: '1.0.0'
}, {
    versionNegotiation: {
        mode: 'auto'
    }
});
await bootstrap.connect(transport());
const discover = bootstrap.getDiscoverResult() as DiscoverResult;
await bootstrap.close();

const worker = new Client({
    name: 'worker',
    version: '1.0.0'
});
await worker.connect(new StreamableHTTPClientTransport(SERVER_URL, { fetch: rolledBack }), {
    prior: {
        kind: 'modern',
        discover
    }
});
// try {
//     await worker.callTool({
//         name: 'product_lookup',
//         arguments: {
//             productId: 'SP001'
//         }
//     })
// } catch (error) {
//     console.log(error);
// }

/*
Các lỗi cần phải xóa Cache
SdkErrorCode.ClientHttpNotImplemented,
SdkErrorCode.MethodNotSupportedByProtocolVersion,
SdkErrorCode.EraNegotiationFailed
*/