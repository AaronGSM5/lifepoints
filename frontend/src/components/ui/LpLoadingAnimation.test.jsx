import React from "react";

import { render } from "@testing-library/react-native";

import LpLoadingAnimation from "./LpLoadingAnimation";

describe("LpLoadingAnimation", () => {
  it("rendert einen beschrifteten Ladeindikator", async () => {
    const { getByRole } = await render(<LpLoadingAnimation />);
    expect(getByRole("progressbar")).toBeTruthy();
  });
});
