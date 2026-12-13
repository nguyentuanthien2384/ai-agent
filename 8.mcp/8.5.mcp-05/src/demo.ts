import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { MCP_SERVER_URL, issueToken } from "./auth-server.js";
import { closeHandler, fetchWithAuth } from "./gate.js";

const makeClient = (token: string) => {
    const transport = new StreamableHTTPClientTransport(new URL(MCP_SERVER_URL), {
        fetch: async (url, init) => {
            const headers = new Headers(init?.headers);
            if (token) {
                headers.set('authorization', `Bearer ${token}`)
            }
            const response = await fetchWithAuth(new Request(url, { ...init, headers }));
            // console.log(...response.headers);
            // console.log(init);

            return response;
        }
    })
    const client = new Client({
        name: 'demo',
        version: '1.0.0'
    }, {
        versionNegotiation: {
            mode: "auto"
        },
    })

    return { client, transport };
}

const attempt = async (label: string, token: string | undefined, run: (c: Client) => Promise<void>) => {
    console.log(label);
    const { client, transport } = makeClient(token!);
    try {
        await client.connect(transport);
        await run(client);
        await client.close();
    } catch (error) {
        console.log('Error', error);
    }
}

// await attempt('no token', undefined, async () => {
//     console.log('Bug');
// })

// await attempt('no token', 'hello', async () => {
//     console.log('Bug');
// })

// await attempt('expired token', await issueToken({
//     subject: 'alice',
//     scopes: ['mcp', 'notes:read'],
//     expiresInSeconds: -60
// }), async () => {
//     console.log('Bug');
// })

// await attempt('another service', await issueToken({
//     subject: 'alice',
//     scopes: ['mcp', 'notes:read'],
//     // audience: 'https://hello.com'
// }), async () => {
//     console.log('Done');
// })

const token = await issueToken({
    subject: 'alice',
    scopes: ['mcp', 'notes:read'],
});

await attempt('another service', token, async (client) => {
    // const who = await client.callTool({
    //     name: 'whoami',
    //     arguments: {}
    // });
    // console.log(who);

    const note = await client.callTool({
        name: 'read_note',
        arguments: {
            noteId: 'n2'
        }
    });
    console.log(note);

    // const result = await client.callTool({
    //     name: 'purge_notes',
    //     arguments: {}
    // });
    // console.log(result);
})