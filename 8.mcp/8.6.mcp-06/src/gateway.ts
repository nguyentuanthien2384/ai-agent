import { Client, StreamableHTTPClientTransport, type PriorDiscovery } from "@modelcontextprotocol/client";
import { SERVER_URL, createWire } from "./wire.js";
import type { DiscoverResult } from "@modelcontextprotocol/server";

const wire = createWire();

const transport = () => new StreamableHTTPClientTransport(SERVER_URL, {
    fetch: wire.fetchWithLog
})

// for (let i = 1; i <= 5; i++) {
//     const client = new Client({
//         name: `worker-${i}`,
//         version: '1.0.0',

//     }, {
//         versionNegotiation: {
//             mode: 'auto'
//         }
//     });

//     await client.connect(transport());

//     await client.close();
// }

// console.log(`Log total`, wire.log.total);
// console.log(`server/discover probes`, wire.log.probes);
// console.log(`Method`, wire.log.methods.join(', '));

// const bootstrap = new Client({
//     name: 'bootstrap',
//     version: '1.0.0'
// }, {
//     versionNegotiation: {
//         mode: 'auto'
//     }
// });

// await bootstrap.connect(transport());

// // const advertisement = bootstrap.getDiscoverResult();
// // 
// // console.log(`advertisement`, JSON.stringify(advertisement));

// const prior: PriorDiscovery = {
//     kind: 'modern',
//     discover: JSON.parse(`{"_meta":{"io.modelcontextprotocol/serverInfo":{"name":"catelog","version":"1.0.0"}},"ttlMs":0,"cacheScope":"private","supportedVersions":["2026-07-28"],"capabilities":{"tools":{"listChanged":true}},"resultType":"complete"}`) as DiscoverResult
// };

// const fleet = await Promise.all([`worker-a`, `worker-b`, `worker-c`, `worker-d`].map(async (name) => {
//     const replica = new Client({ name, version: '1.0.0' });
//     await replica.connect(transport(), { prior });
//     return replica;
// }))

// console.log(`Log total`, wire.log.total);
// console.log(`server/discover probes`, wire.log.probes);
// console.log(`Method`, wire.log.methods.join(', '));

// const proof = await fleet[0]?.callTool({
//     name: 'lookup_product',
//     arguments: {
//         productId: 'SP001'
//     }
// });

// console.log(proof?.content);

// console.log(`Log total`, wire.log.total);
// console.log(`server/discover probes`, wire.log.probes);
// console.log(`Method`, wire.log.methods.join(', '));

// for (const replica of fleet) {
//     await replica.close();
// }
// await bootstrap.close();

const modes = [
    // {
    //     label: 'no option', options: {}
    // },
    {
        label: 'mode auto', options: {
            versionNegotiation: {
                mode: 'auto'
            }
        } as const
    }
]

for (const { label, options } of modes) {
    const client = new Client({
        name: 'demo',
        version: '1.0.0'
    }, options);
    await client.connect(transport());
    await client.discover();
    const discover = client.getDiscoverResult();
    console.log(label, client.getProtocolEra(), discover);

}

await wire.close();