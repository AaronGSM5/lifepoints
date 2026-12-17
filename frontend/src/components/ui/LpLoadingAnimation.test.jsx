import React from "react";

import { act, render } from "@testing-library/react-native";

import { Duration } from "@/constants/Motion";

import LpLoadingAnimation from "./LpLoadingAnimation";

describe("LpLoadingAnimation", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("rendert einen beschrifteten Ladeindikator", async () => {
    const { getByRole } = await render(<LpLoadingAnimation />);
    expect(getByRole("progressbar")).toBeTruthy();
  });

  it("meldet erst nach dem Ende des Ladens, dass das LP fertig gezeichnet ist", async () => {
    const onFinished = jest.fn();
    const { rerender } = await render(<LpLoadingAnimation loading onFinished={onFinished} />);

    await act(async () => {
      jest.advanceTimersByTime(Duration.draw * 2);
    });
    expect(onFinished).not.toHaveBeenCalled();

    await rerender(<LpLoadingAnimation loading={false} onFinished={onFinished} />);
    await act(async () => {
      jest.advanceTimersByTime(Duration.normal);
    });
    expect(onFinished).toHaveBeenCalledTimes(1);
  });
});
