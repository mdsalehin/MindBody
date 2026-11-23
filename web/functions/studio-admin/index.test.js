import { describe, expect, it } from "vitest";
import { checkCreate, makeStudioId, newStudioRow, splitName } from "./index.js";

describe("checkCreate", () => {
  it("cleans a valid request", () => {
    expect(checkCreate({ studioName: "  Iron   Temple ", businessType: "gym", ownerName: " Karim  Uddin ", ownerEmail: " Karim@Example.COM " })).toEqual({
      ok: true,
      value: { studioName: "Iron Temple", businessType: "gym", ownerName: "Karim Uddin", ownerEmail: "karim@example.com" }
    });
  });

  it("refuses bad input", () => {
    const good = { studioName: "Iron Temple", businessType: "gym", ownerName: "Karim", ownerEmail: "k@x.co" };
    expect(checkCreate({ ...good, studioName: "I" }).error).toBe("bad_studio_name");
    expect(checkCreate({ ...good, businessType: "spa" }).error).toBe("bad_business_type");
    expect(checkCreate({ ...good, ownerName: "" }).error).toBe("bad_name");
    expect(checkCreate({ ...good, ownerEmail: "nope" }).error).toBe("bad_email");
    expect(checkCreate(undefined).ok).toBe(false);
  });
});

describe("makeStudioId", () => {
  it("makes a readable slug with a 4-letter suffix", () => {
    expect(makeStudioId("Iron Temple Gym!", () => 0)).toBe("iron-temple-gym-aaaa");
    expect(makeStudioId("Flow Fitness")).toMatch(/^flow-fitness-[a-z0-9]{4}$/);
  });

  it("falls back for names with no Latin letters", () => {
    expect(makeStudioId("জিম", () => 0)).toBe("studio-aaaa");
  });
});

describe("newStudioRow", () => {
  it("starts with Bangladesh defaults and 3 grace days", () => {
    const row = newStudioRow("x-1", { studioName: "Iron Temple", businessType: "gym" });
    expect(row).toMatchObject({ studioId: "x-1", name: "Iron Temple", businessType: "gym", currencyCode: "BDT", timeZone: "Asia/Dhaka", graceDays: 3, isActive: true });
  });
});

describe("splitName", () => {
  it("splits the first name from the rest", () => {
    expect(splitName("Karim Uddin Ahmed")).toEqual({ firstName: "Karim", lastName: "Uddin Ahmed" });
  });
});
