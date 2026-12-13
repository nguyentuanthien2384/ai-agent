import { createServer as createHttpServer } from "http";
import { localhostHostValidation, localhostOriginValidation, toNodeHandler, type NodeIncomingMessageLike } from "@modelcontextprotocol/node";
import { createMcpHandler } from "@modelcontextprotocol/server";

import { createServer } from "./server.js";

const PORT = 3000;

const handler = createMcpHandler(({ era }) => {
    console.log('[Factory] building an instance for a request on the: ' + era);
    return createServer();
})

const nodeHandler = toNodeHandler(handler);
const validateHost = localhostHostValidation();
const validateOrigin = localhostOriginValidation();

const server = createHttpServer((req, res) => {
    if (!validateHost(req, res) || !validateOrigin(req, res)) {
        return;
    }
    console.log(req.headers);
    void nodeHandler(req as NodeIncomingMessageLike, res);
});

server.listen(PORT, '127.0.0.1', () => {
    console.log(`Http server running`);
});

process.on("SIGINT", async () => {
    await handler.close();
    server.close();
    process.exit(1);
})