import fs from "fs";
import path from "path";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./server.js";

const logFile = path.join(import.meta.dirname, 'logs', 'mcp-spawn.log');
fs.mkdirSync(path.dirname(logFile), { recursive: true });
fs.appendFileSync(logFile, `${new Date().toISOString()}\n`);

void serveStdio(createServer);

console.error('order-service MCP Server running on stdio');