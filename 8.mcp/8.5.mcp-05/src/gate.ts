//Phụ thuộc vào auth server
import { createMcpHandler, requireBearerAuth } from "@modelcontextprotocol/server";

import { MCP_SERVER_URL } from "./auth-server.js";
import { createServer, verifyAccessToken } from "./server.js";

const gate = requireBearerAuth({
    verifier: { verifyAccessToken },
    requiredScopes: ['mcp'],
    expectedResource: new URL(MCP_SERVER_URL),
    resourceMetadataUrl: `${new URL(MCP_SERVER_URL).origin}/.well-known/oauth-protected-resource/mcp`
});

const handler = createMcpHandler(createServer);

export const fetchWithAuth = async (request: Request): Promise<Response> => {
    const auth = await gate(request);

    if (auth instanceof Response) {
        return auth;
    }
    return handler.fetch(request, { authInfo: auth })
}

export const closeHandler = async () => {
    await handler.close();
}