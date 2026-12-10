import { Colors } from "./Colors";
import { Shadows } from "./Shadows";

describe("Shadows", () => {
  it.each(["card", "raised", "floating", "sheet"])("%s ist ein boxShadow-String mit Schattenfarbe", (token) => {
    expect(Shadows[token]).toMatch(/^-?\d+px -?\d+px \d+px rgba\(0, 0, 0, [\d.]+\)$/);
  });

  it("card behält den seitlichen Versatz", () => {
    expect(Shadows.card).toBe("-2px 0px 5px rgba(0, 0, 0, 0.2)");
  });

  it("glow nutzt die übergebene Farbe", () => {
    expect(Shadows.glow(Colors.gold)).toBe(`0px 0px 10px ${Colors.gold}`);
  });
});
