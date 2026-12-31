import { describe, expect, it } from "vitest";
import { formatShortDate } from "./formatDate";

describe("formatShortDate", () => {
  it("no corre un día las fechas sin hora", () => {
    expect(formatShortDate("2026-08-18")).toMatch(/^18 AGO/);
  });
});
