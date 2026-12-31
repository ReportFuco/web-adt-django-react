import { describe, expect, it } from "vitest";
import { formatEventTime, getEventDateItems } from "./eventDates";

describe("hora de los eventos", () => {
  it("conserva la hora de cada fecha", () => {
    const items = getEventDateItems({ fechas: [{ id: 1, fecha: "2027-01-02", hora: "23:00:00" }] });
    expect(items[0].hora).toBe("23:00:00");
  });

  it("muestra horas y minutos, o nada si falta", () => {
    expect(formatEventTime("23:00:00")).toBe("23:00 h");
    expect(formatEventTime(null)).toBe("");
  });
});
