import { StyleSheet } from "react-native";

import { render } from "@testing-library/react-native";

import { Colors } from "@/constants/Colors";
import { Radius } from "@/constants/Radius";
import { useReducedMotion } from "@/hooks/useReducedMotion";

import AppSkeleton from "./AppSkeleton";

jest.mock("@/hooks/useReducedMotion", () => ({ useReducedMotion: jest.fn(() => false) }));

const skeletonStyle = (screen) => StyleSheet.flatten(screen.toJSON().props.style);

describe("AppSkeleton", () => {
  beforeEach(() => {
    useReducedMotion.mockReset();
    useReducedMotion.mockReturnValue(false);
  });

  it("draws a surfaceRaised placeholder with the given size and radius", async () => {
    const screen = await render(<AppSkeleton width={80} height={20} radius="round" />);

    expect(skeletonStyle(screen)).toMatchObject({
      width: 80,
      height: 20,
      borderRadius: Radius.full,
      backgroundColor: Colors.surfaceRaised
    });
  });

  it("stays fully visible with Reduce Motion", async () => {
    useReducedMotion.mockReturnValue(true);
    const screen = await render(<AppSkeleton height={10} />);

    expect(skeletonStyle(screen)).toMatchObject({ opacity: 1, borderRadius: Radius.sm });
  });

  it("is hidden from screen readers", async () => {
    const screen = await render(<AppSkeleton height={10} />);
    const { props } = screen.toJSON();

    expect(props.accessibilityElementsHidden).toBe(true);
    expect(props.importantForAccessibility).toBe("no-hide-descendants");
  });
});
