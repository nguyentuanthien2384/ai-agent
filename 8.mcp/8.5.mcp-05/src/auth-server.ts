import { SignJWT, jwtVerify } from "jose";
//ISSUER
//MCP_SERVER_URL

export const ISSUER = 'https://auth.example.com';
export const MCP_SERVER_URL = 'https://api.example.com/mcp';

const secret = crypto.getRandomValues(new Uint8Array(32));

export interface TokenOptions {
    subject: string;
    scopes: string[];
    audience?: string;
    expiresInSeconds?: number;
}

export const issueToken = async (options: TokenOptions) => {
    const { subject, scopes, audience = MCP_SERVER_URL, expiresInSeconds = 3600 } = options;
    return await new SignJWT({
        scope: scopes.join(' ')
    })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuer(ISSUER)
        .setSubject(subject)
        .setAudience(audience)
        .setIssuedAt()
        .setExpirationTime(Math.floor(Date.now() / 1000) + expiresInSeconds)
        .sign(secret)
}

export interface VerifiedClaims {
    sub: string;
    aud: string | string[];
    scope: string;
    exp: number;
}

export const verifyToken = async (token: string) => {
    const { payload } = await jwtVerify(token, secret, {
        issuer: ISSUER
    });

    return payload as unknown as VerifiedClaims;
}

export const authorizationServerMetadata = {
    issuer: ISSUER,
    authorization_endpoint: `${ISSUER}/authorize`,
    token_endpoint: `${ISSUER}/token`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    authorization_response_iss_parameter_supported: true
}