import { parse } from "@babel/parser";

import { findViolations, listSourceFiles } from "./sourceFiles.testUtils";

// Ein drückbares Element darf kein weiteres drückbares Element enthalten: im Web wird daraus
// ein <button> im <button> (ungültiges HTML, Hydration-Fehler), und Screenreader finden das
// innere Element nicht zuverlässig. Geprüft wird die JSX-Verschachtelung innerhalb einer Datei.

// Immer drückbar
const PRESSABLE = new Set([
  "Pressable",
  "AnimatedPressable",
  "AppPressable",
  "AppButton",
  "AppIconButton",
  "BackButton",
  "CloseButton",
  "ConfirmableIcon",
  "Link"
]);
// Nur drückbar, wenn onPress gesetzt ist
const PRESSABLE_WITH_ON_PRESS = new Set(["BaseCard", "Icon", "AppText", "AppBadge", "LpPoints", "AppCheckbox"]);

const elementName = ({ name }) =>
  name.type === "JSXMemberExpression" ? `${name.object.name}.${name.property.name}` : name.name;

const isPressable = (opening) => {
  const name = elementName(opening);
  if (PRESSABLE.has(name)) return true;
  return (
    PRESSABLE_WITH_ON_PRESS.has(name) &&
    opening.attributes.some((attribute) => attribute.type === "JSXAttribute" && attribute.name.name === "onPress")
  );
};

const findNested = (source) => {
  const ast = parse(source, { sourceType: "module", plugins: ["jsx"] });
  const found = [];
  const visit = (node, outer) => {
    if (!node || typeof node.type !== "string") return;
    let current = outer;
    if (node.type === "JSXElement" && isPressable(node.openingElement)) {
      const name = elementName(node.openingElement);
      if (outer) found.push(`<${name}> (Z. ${node.loc.start.line}) in <${outer.name}> (Z. ${outer.line})`);
      current = { name, line: node.loc.start.line };
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === "loc") continue;
      if (Array.isArray(value)) value.forEach((child) => visit(child, current));
      else if (value && typeof value.type === "string") visit(value, current);
    }
  };
  visit(ast.program, null);
  return found;
};

// Nur .jsx: JSX steht in diesem Projekt ausschließlich in .jsx-Dateien
const files = listSourceFiles({ extension: /\.jsx$/ });

describe("keine drückbaren Elemente in drückbaren Elementen", () => {
  it("erkennt eine Verschachtelung", () => {
    expect(findNested("<AppPressable><AppButton title='x' /></AppPressable>")).toHaveLength(1);
    expect(findNested("<BaseCard><Icon name='x' onPress={f} /></BaseCard>")).toHaveLength(0);
  });

  it("keine Verschachtelung im Code", () => {
    expect(findViolations(files, findNested)).toEqual([]);
  });
});
