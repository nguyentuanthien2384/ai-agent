import fs from "fs";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./server.js";

fs.appendFileSync(import.meta.dirname + '/logs/mcp-spawn.log', `${new Date().toISOString()}\n`);

void serveStdio(createServer);

console.error('order-service MCP Server running on stdio');