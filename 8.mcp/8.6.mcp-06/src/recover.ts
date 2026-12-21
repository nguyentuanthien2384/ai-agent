import { Client, SdkError, SdkErrorCode, StreamableHTTPClientTransport, type CallToolResult, type DiscoverResult, type PriorDiscovery } from "@modelcontextprotocol/client"
import { createWire, SERVER_URL } from "./wire.js";
const wire = createWire();
type Entry = {
    verdict: PriorDiscovery; storedAt: number
}

const verdicts = new Map<string, Entry>();
const HORIZON_MS = 24 * 60 * 60 * 1000;
const isFresh = (entry: Entry): boolean => Date.now() - entry.storedAt < HORIZON_MS;

const transport = () => new StreamableHTTPClientTransport(SERVER_URL, {
    fetch: wire.fetchWithLog
});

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

verdicts.set('catalog', {
    verdict: {
        kind: 'modern',
        discover
    },
    storedAt: Date.now()
})

let probes = 0;
const countingFetch: typeof fetch = async (input, init) => {
    const body = typeof init?.body === 'string' ? init.body : '';
    if (body.includes('server/discover')) {
        probes++;
    }
    return rolledBack(input, init);
}

const connectCached = async (key: string): Promise<Client> => {
    const entry = verdicts.get(key);
    const prior = entry && isFresh(entry) ? entry.verdict : undefined;
    const client = new Client({
        name: 'worker', version: '1.0.0'
    }, {
        versionNegotiation: {
            mode: 'auto'
        }
    })
    await client.connect(new StreamableHTTPClientTransport(SERVER_URL, { fetch: countingFetch }), { prior: prior! });

    if (!prior) {
        const fresh = client.getDiscoverResult();
        console.log(fresh);
        verdicts.set(key, {
            verdict: fresh ? { kind: 'modern', discover: fresh } : {
                kind: 'legacy'
            },
            storedAt: Date.now()
        })
    }

    return client;
}

const ERA_SUSPECT: readonly SdkErrorCode[] = [
    SdkErrorCode.ClientHttpNotImplemented,
    SdkErrorCode.MethodNotSupportedByProtocolVersion,
    SdkErrorCode.EraNegotiationFailed
];

const isEraSupport = (error: unknown): boolean => {
    return error instanceof SdkError && ERA_SUSPECT.includes(error.code);
}

const callWithRecover = async (key: string, name: string, args: Record<string, unknown>): Promise<CallToolResult> => {
    let client = await connectCached(key);
    try {
        return await client.callTool({ name, arguments: args })
    } catch (error) {
        if (!isEraSupport(error)) {
            throw error;
        }
        await client.close();

        verdicts.delete(key);

        client = await connectCached(key);
        return await client.callTool({ name, arguments: args });
    } finally {
        await client.close();
    }
}

try {
    const result = await callWithRecover('catalog', 'lookup_product', {
        productId: 'SP001'
    });
    console.log(result);
} catch (error) {
    console.log(error);
}

console.log(`probes: ${probes}`);
console.log(`cached: ${JSON.stringify(verdicts.get('catalog')?.verdict.kind)}`);

await wire.close();