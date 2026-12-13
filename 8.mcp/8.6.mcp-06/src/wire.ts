import { createMcpHandler } from "@modelcontextprotocol/server";
import { createServer } from "./server.js";

export type WireLog = {
    total: number;
    probes: number;
    methods: string[]
}

export const createWire = () => {
    const handler = createMcpHandler(() => createServer());
    const log: WireLog = { total: 0, probes: 0, methods: [] };

    const fetchWithLog: typeof fetch = async (input, init) => {
        const body = typeof init?.body === 'string' ? init.body : '';
        if (body) {
            log.total++;
            const method = /"method"\s*:\s*"([^"]+)"/.exec(body)?.[1];
            if (method) {
                log.methods.push(method);
                if (method === 'server/discover') {
                    log.probes++;
                }
            }
        }

        return handler.fetch(new Request(input as URL, init));
    }

    const reset = () => {
        log.total = 0;
        log.probes = 0;
        log.methods.length = 0;
    }

    return {
        handler, log, fetchWithLog, reset, close: () => handler.close()
    }
}

export const SERVER_URL = new URL('http://catelog.local/mcp');