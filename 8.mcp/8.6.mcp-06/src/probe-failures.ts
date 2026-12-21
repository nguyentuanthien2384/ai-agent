import { Client, SdkError, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { createWire, SERVER_URL } from "./wire.js";

//CASE 1
// const wire = createWire();

// const unauthorized: typeof fetch = async (input, init) => {
//     const body = typeof init?.body === 'string' ? init.body : '';
//     if (body.includes('"server/discover"')) {
//         return new Response(JSON.stringify({ error: 'invalid_token' }), {
//             status: 401,
//             headers: {
//                 'content-type': 'application/json',
//                 'www-authenticate': 'Bearer error="invalid_token"'
//             }
//         });
//     }
//     return wire.fetchWithLog(input, init);
// };

// const blocked = new Client({ name: 'worker', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } });
// try {
//     await blocked.connect(new StreamableHTTPClientTransport(SERVER_URL, { fetch: unauthorized }));
// } catch (error) {
//     console.log(error);
// }

//CASE 2
// const dead: typeof fetch = async () => {
//     throw new TypeError('fetch failed');
// };

// const toDead = new Client({ name: 'worker', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } });
// try {
//     await toDead.connect(new StreamableHTTPClientTransport(SERVER_URL, { fetch: dead }));
// } catch (error) {
//     console.log(error);
// }

//CASE 3

const rules = [
    ['HTTP 401 or 403', 'ClientHttpAuthentication', 'never an era verdict'],
    ['network failure, probe', 'EraNegotiationFailed + cause', 'never an era verdict'],
    ['HTTP 404 or -32601 on server/discover', 'legacy verdict', 'cacheable'],
    ['stdio silence until timeout', 'legacy verdict', 'cacheable'],
    ['stale prior, no shared version', 'EraNegotiationFailed, no cause', 're-probe and re-persist']
];

for (const [signal, meaning, action] of rules) {
    console.log(`  ${signal!.padEnd(38)} ${meaning!.padEnd(30)} ${action}`);
}