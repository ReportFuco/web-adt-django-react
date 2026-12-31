import { describe, expect, it } from "vitest";
import { getYoutubeId } from "./youtube";

describe("getYoutubeId", () => {
  it.each([
    '<iframe src="https://www.youtube.com/embed/n4Xf1H7j2bQ?si=abc"></iframe>',
    '<a href="https://youtu.be/n4Xf1H7j2bQ">set</a>',
    "https://www.youtube.com/live/n4Xf1H7j2bQ?si=abc",
    "https://www.youtube.com/watch?app=desktop&amp;v=n4Xf1H7j2bQ",
  ])("reconoce %s", (html) => {
    expect(getYoutubeId(html)).toBe("n4Xf1H7j2bQ");
  });

  it("devuelve null si no hay video", () => {
    expect(getYoutubeId("https://youtube.com/@HORBERLIN")).toBeNull();
    expect(getYoutubeId(undefined)).toBeNull();
  });
});
