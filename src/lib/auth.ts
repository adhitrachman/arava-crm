import crypto from "node:crypto";

export const SESSION_COOKIE = "arava_session";

function getSecret(): string {
  return process.env.ARAVA_AUTH_SECRET || "arava-crm-default-secret-change-in-prod";
}

export function getExpectedCredentials() {
  return {
    username: process.env.ARAVA_USER || "arava",
    password: process.env.ARAVA_PASS || "arava2027",
  };
}

export function createSessionToken(username: string): string {
  const payload = Buffer.from(JSON.stringify({ u: username, t: Date.now() })).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return sig === expectedSig;
}
