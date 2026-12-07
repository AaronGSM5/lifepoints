import fs from "fs";
import path from "path";

import { Colors } from "./Colors";
import { Curve, Duration, Press, Spring } from "./Motion";
import { Radius } from "./Radius";
import { Shadows } from "./Shadows";
import { Spacing } from "./Spacing";
import { FontFamily, Typography } from "./Typography";

// DESIGN.md beschreibt jeden Token. Kommt ein Token im Code dazu, muss er dort ergänzt werden.
const DOC = fs.readFileSync(path.join(__dirname, "..", "..", "DESIGN.md"), "utf8");

const TOKENS = { Colors, Typography, FontFamily, Spacing, Radius, Shadows, Duration, Curve, Spring, Press };

// Token-Namen stehen in DESIGN.md in Backticks; `glow(color)` zählt für glow.
const documented = (key) => new RegExp("`" + key + "(\\([^`]*\\))?`").test(DOC);

describe("DESIGN.md deckt alle Tokens ab", () => {
  describe.each(Object.entries(TOKENS))("%s", (_, group) => {
    it.each(Object.keys(group))("%s", (key) => {
      expect(documented(key)).toBe(true);
    });
  });
});
