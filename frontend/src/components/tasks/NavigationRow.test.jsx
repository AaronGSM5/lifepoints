import { StyleSheet } from "react-native";

import { render } from "@testing-library/react-native";

import { Colors } from "@/constants/Colors";

import NavigationRow from "./NavigationRow";

describe("NavigationRow", () => {
  it("keeps the default text color on inactive tabs and the accent on the active tab", async () => {
    const { getByText } = await render(<NavigationRow tabs={["Today", "Catalog"]} activeIndex={0} />);

    expect(StyleSheet.flatten(getByText("Today").props.style).color).toBe(Colors.accent);
    expect(StyleSheet.flatten(getByText("Catalog").props.style).color).toBe(Colors.text);
  });
});
