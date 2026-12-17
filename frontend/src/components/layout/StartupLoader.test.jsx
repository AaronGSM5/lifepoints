import React from "react";

import { act, render } from "@testing-library/react-native";

import { Duration } from "@/constants/Motion";

import StartupLoader from "./StartupLoader";

// Zeichnen und Ausblenden melden ihr Ende aus der Animation selbst, also erst im nächsten Frame danach
const FRAME_SLACK_MS = 50;

describe("StartupLoader", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("zeigt den Loader erst nach der Verzögerung und meldet es", async () => {
    const onShown = jest.fn();
    const { queryByRole } = await render(<StartupLoader ready={false} onShown={onShown} />);

    expect(queryByRole("progressbar")).toBeNull();
    expect(onShown).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(Duration.loaderDelay);
    });

    expect(queryByRole("progressbar")).toBeTruthy();
    expect(onShown).toHaveBeenCalledTimes(1);
  });

  it("zeigt den Loader nie, wenn der Start vor der Verzögerung fertig ist", async () => {
    const onShown = jest.fn();
    const { queryByRole, rerender } = await render(<StartupLoader ready={false} onShown={onShown} />);

    await rerender(<StartupLoader ready onShown={onShown} />);
    await act(async () => {
      jest.advanceTimersByTime(Duration.loaderDelay * 2);
    });

    expect(queryByRole("progressbar")).toBeNull();
    expect(onShown).not.toHaveBeenCalled();
  });

  it("zeichnet nach dem Start in normaler Geschwindigkeit zu Ende und verschwindet dann", async () => {
    const { queryByRole, rerender } = await render(<StartupLoader ready={false} />);

    await act(async () => {
      jest.advanceTimersByTime(Duration.loaderDelay);
    });
    await rerender(<StartupLoader ready />);

    // Direkt nach dem Start und noch kurz vor dem Ende des Zeichnens ist er sichtbar
    await act(async () => {
      jest.advanceTimersByTime(Duration.draw - 1);
    });
    expect(queryByRole("progressbar")).toBeTruthy();

    // Danach Ende des Zeichnens, dann Ausblenden (je ein Frame Meldeweg, getrennte Schritte, damit React
    // dazwischen rendert): weg
    await act(async () => {
      jest.advanceTimersByTime(1 + FRAME_SLACK_MS);
    });
    expect(queryByRole("progressbar")).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(Duration.normal + FRAME_SLACK_MS);
    });
    expect(queryByRole("progressbar")).toBeNull();
  });
});
