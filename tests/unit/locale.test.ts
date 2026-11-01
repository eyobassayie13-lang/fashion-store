import { describe, expect, it } from "vitest";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { centsToBirrInput, formatDate, formatETB, parseBirrToCents, slugify } from "@/lib/format";
import { compareSizes } from "@/lib/sizes";

describe("Ethiopian phone numbers", () => {
  it.each([
    ["0911 234 567", "+251911234567"],
    ["0711234567", "+251711234567"],
    ["+251 911-234-567", "+251911234567"],
    ["251911234567", "+251911234567"],
    ["911234567", "+251911234567"],
    ["0111234567", "+251111234567"],
    ["+44 20 7946 0958", "+442079460958"],
  ])("normalises %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });
  it.each(["", "12345", "0811234567", "+2519112345", "abc"])("rejects %s", (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
  it("formats for display in local style", () => {
    expect(formatPhone("+251911234567")).toBe("0911 234 567");
  });
});

describe("money and dates", () => {
  it("formats birr", () => {
    expect(formatETB(260_000)).toBe("ETB 2,600");
    expect(formatETB(1050)).toBe("ETB 10.50");
  });
  it("parses admin birr input without floating point errors", () => {
    expect(parseBirrToCents("1,250.5")).toBe(125_050);
    expect(parseBirrToCents("0.29")).toBe(29);
    expect(parseBirrToCents("12.345")).toBeNull();
    expect(parseBirrToCents("-5")).toBeNull();
    expect(parseBirrToCents("")).toBeNull();
    expect(centsToBirrInput(125_050)).toBe("1250.50");
  });
  it("shows dates in Addis Ababa time", () => {
    // 22:30 UTC is 01:30 the next day in Addis Ababa (UTC+3).
    expect(formatDate(new Date("2026-12-15T22:30:00Z"))).toBe("16 Dec 2026");
  });
  it("slugifies", () => {
    expect(slugify("  Wide-Leg Pleated Trousers! ")).toBe("wide-leg-pleated-trousers");
  });
  it("sorts sizes the way shoppers expect", () => {
    expect(["XL", "S", "M", "XS", "L"].sort(compareSizes)).toEqual(["XS", "S", "M", "L", "XL"]);
    expect(["34", "30", "32"].sort(compareSizes)).toEqual(["30", "32", "34"]);
  });
});
