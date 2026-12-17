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

  it("zeichnet nach Ladeende in normaler Geschwindigkeit zu Ende, bevor es onFinished meldet", async () => {
    const onFinished = jest.fn();
    const { rerender } = await render(<LpLoadingAnimation loading onFinished={onFinished} />);

    await act(async () => {
      jest.advanceTimersByTime(Duration.draw / 2);
    });
    await rerender(<LpLoadingAnimation loading={false} onFinished={onFinished} />);

    // Ladeende bei halber Zeichenzeit: es bleibt bei der restlichen halben Zeichenzeit
    await act(async () => {
      jest.advanceTimersByTime(Duration.draw / 2 - 1);
    });
    expect(onFinished).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it("lässt den Puls nach dem Zeichnen kurz ausklingen, bevor es onFinished meldet", async () => {
    const onFinished = jest.fn();
    const { rerender } = await render(<LpLoadingAnimation loading onFinished={onFinished} />);

    await act(async () => {
      jest.advanceTimersByTime(Duration.draw * 2);
    });
    expect(onFinished).not.toHaveBeenCalled();

    await rerender(<LpLoadingAnimation loading={false} onFinished={onFinished} />);
    await act(async () => {
      jest.advanceTimersByTime(Duration.short);
    });
    expect(onFinished).toHaveBeenCalledTimes(1);
  });
});
