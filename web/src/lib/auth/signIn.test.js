import { describe, expect, it } from "vitest";
import { readSignInResponse, safeReturnTo } from "./signIn";
describe("readSignInResponse", () => {
    it("returns the tokens IAM sends on success", () => {
        expect(readSignInResponse({ access_token: "a", refresh_token: "r", expires_in: 900 })).toEqual({
            ok: true,
            tokens: { accessToken: "a", refreshToken: "r" }
        });
    });
    it("accepts a session IAM kept in its cookie (the browser case)", () => {
        expect(readSignInResponse({ token_type: "Bearer", expires_in: 900, cookie_set: true })).toEqual({ ok: true });
        expect(readSignInResponse({ cookie_set: false })).toEqual({ ok: false, failure: "rejected", message: undefined });
    });
    it("reads a wrong email or password as badPassword", () => {
        expect(readSignInResponse({ error: "invalid_username_password", error_description: "Invalid username or password" })).toEqual({
            ok: false,
            failure: "badPassword"
        });
    });
    it("passes any other refusal through with IAM's message", () => {
        expect(readSignInResponse({ error: "user_locked", error_description: "Account is locked" })).toEqual({
            ok: false,
            failure: "rejected",
            message: "Account is locked"
        });
        expect(readSignInResponse(undefined)).toEqual({ ok: false, failure: "rejected", message: undefined });
    });
});
describe("safeReturnTo", () => {
    it("keeps a path inside the app", () => {
        expect(safeReturnTo("/members")).toBe("/members");
        expect(safeReturnTo("/schedule?week=2")).toBe("/schedule?week=2");
    });
    it("sends anything else home", () => {
        for (const raw of [undefined, null, "", "https://evil.com", "//evil.com", "/\\evil.com", "/login", "/forgot-password?x=1"]) {
            expect(safeReturnTo(raw)).toBe("/");
        }
    });
});
