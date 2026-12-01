import { readFileSync, rmSync } from "fs";

import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const LOG = import.meta.dirname + '/logs/mcp-spawn.log';

const countStarts = () => {
    try {
        return readFileSync(LOG, 'utf-8').trim().split('\n').filter(Boolean).length;
    } catch {
        return 0;
    }
}

const connectOne = async (options: ConstructorParameters<typeof Client>[1]) => {
    const client = new Client({
        name: 'spawn-demo',
        version: '1.0.0',
    }, options);

    await client.connect(
        new StdioClientTransport({
            command: 'npx',
            args: ['tsx', 'src/stdio.ts'],
            stderr: 'ignore'
        })
    );

    const era = client.getProtocolEra();

    await client.close();
    return era;
}

rmSync(LOG, {
    force: true
})

//1. 
// const legancyEra = await connectOne({});
// console.log('era:', legancyEra);
// console.log('server process spawn:', countStarts());

//2.
const modernEra = await connectOne({
    versionNegotiation: {
        mode: "legacy"
    }
});
console.log('era:', modernEra);
console.log('server process spawn:', countStarts());
