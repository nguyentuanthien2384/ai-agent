import { McpServer, OAuthError, OAuthErrorCode, requireScopes } from "@modelcontextprotocol/server";
import type { AuthInfo } from "@modelcontextprotocol/server";
import z from "zod";

import { MCP_SERVER_URL, verifyToken } from "./auth-server.js";

export const verifyAccessToken = async (token: string): Promise<AuthInfo> => {
    let claims;
    try {
        claims = await verifyToken(token);
    } catch (error) {
        // console.log(error);
        throw new OAuthError(OAuthErrorCode.InvalidToken, 'Token invalid')
    }

    const serverOrigin = new URL(MCP_SERVER_URL).origin;
    const audience = [claims.aud ?? []].flat().find((entry) => URL.canParse(entry) && new URL(entry).origin === serverOrigin);


    return {
        token,
        clientId: claims.sub,
        scopes: claims.scope.split(' ').filter(Boolean),
        expiresAt: claims.exp,
        resource: audience ? new URL(audience) : undefined!
    }
}

interface Note {
    id: string;
    owner: string;
    text: string;
}

const notes = new Map<string, Note>([
    ['n1', { id: 'n1', owner: 'alice', text: 'Note 1' }],
    ['n2', { id: 'n2', owner: 'hoangan', text: 'Note 2' }],
])

export const createServer = (): McpServer => {
    const server = new McpServer({
        name: 'notes-service',
        version: '1.0.0'
    });

    server.registerTool(
        'whoami',
        {
            title: 'Report the authenticated caller',
            description:
                'Report which principal the current access token belongs to and which scopes it carries. ' +
                'Use when the user asks who they are signed in as. ' +
                'Takes no arguments. ' +
                'Do not use this tool to change identity.',
            annotations: {
                readOnlyHint: true
            }
        },
        async (ctx) => {
            const caller = ctx.http?.authInfo
            if (!caller) {
                return {
                    content: [{ type: 'text', text: 'No HTTP auth context' }],
                    isError: true
                }
            }
            return {
                content: [{ type: 'text', text: `${caller.clientId} [${caller.scopes.join(' ')}]` }]
            }
        }
    );

    server.registerTool(
        'read_note',
        {
            title: 'Read a note',
            description:
                'Read the content of one note owned by the caller. ' +
                'Use when the user asks to see a specific note. ' +
                'Requires a note id. ' +
                'Do not use this tool to delete or list notes.',
            inputSchema: z.object({
                noteId: z.string()
            }),
            scopeChallenge: ({ request, authInfo }) => {

                if (authInfo?.scopes.includes('notes:read')) {
                    return;
                }
                return {
                    scopes: ['notes:read']
                }
            },
            annotations: {
                readOnlyHint: true
            }
        },
        async ({ noteId }, ctx) => {

            const note = notes.get(noteId);
            if (!note) {
                return {
                    content: [{ type: 'text', text: `No note ${noteId}` }],
                    isError: true
                }
            }

            const caller = ctx.http?.authInfo?.clientId;
            if (note.owner !== caller) {
                return {
                    content: [{ type: 'text', text: `Note ${noteId} does not belong to ${caller}` }],
                    isError: true
                }
            }

            return {
                content: [{ type: 'text', text: note.text }]
            }
        }
    )

    server.registerTool('purge_notes', {
        title: 'Delete every note',
        description:
            'Delete every note owned by the caller. ' +
            'Use only when the user explicitly asks to delete all of their notes. ' +
            'Takes no arguments. ' +
            'Do not use this tool to delete a single note.',
        scopeChallenge: requireScopes('notes:write'),
        annotations: {
            readOnlyHint: false, destructiveHint: true
        },
    }, async (ctx) => {
        const caller = ctx.http?.authInfo?.clientId;
        for (const [id, note] of notes) {
            if (note.owner === caller) {
                notes.delete(id);
            }
        }
        return {
            content: [{ type: 'text', text: `All notes of ${caller} deleted.` }]
        }
    })

    return server;
}

//Thứ tự
//Request -> scopeChallenge callback -> zod parse input schema -> tool handler