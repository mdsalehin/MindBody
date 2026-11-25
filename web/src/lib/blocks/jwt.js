export function decodeJwtPayload(token) {
    const [, payload] = token.split(".");
    if (!payload)
        throw new Error("Invalid JWT: missing payload");
    const normalized = payload.replaceAll("-", "+").replaceAll("_", "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
}
export function jwtExpiryMs(token) {
    const payload = decodeJwtPayload(token);
    return typeof payload.exp === "number" ? payload.exp * 1000 : undefined;
}
export function isJwtExpired(token, skewMs = 30_000) {
    let expiry;
    try {
        expiry = jwtExpiryMs(token);
    }
    catch {
        return true;
    }
    if (!expiry)
        return false;
    return Date.now() + skewMs >= expiry;
}
