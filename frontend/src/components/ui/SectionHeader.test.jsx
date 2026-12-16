import React from "react";

import { fireEvent, render } from "@testing-library/react-native";

import { Icon } from "@/components/icons/Icon";
import SectionHeader from "@/components/ui/SectionHeader";

describe("SectionHeader", () => {
  afterEach(() => jest.restoreAllMocks());

  it("gibt rightAccessibilityLabel an den Icon-Button weiter", async () => {
    const warn = jest.spyOn(console, "warn");
    const onRightPress = jest.fn();
    const { getByLabelText } = await render(
      <SectionHeader
        title="Aktive Aufgaben"
        rightIcon={<Icon name="survey" />}
        rightAccessibilityLabel="Quests öffnen"
        onRightPress={onRightPress}
      />
    );

    await fireEvent.press(getByLabelText("Quests öffnen"));

    expect(onRightPress).toHaveBeenCalledTimes(1);
    // Mit Label meldet AppButton keinen unbeschrifteten Icon-Button
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining("Icon-Only-Button"));
  });

  it("nutzt ohne Label den Text des rechten Buttons als Beschriftung", async () => {
    const { getByLabelText } = await render(
      <SectionHeader title="Feed" rightLabel="Alle anzeigen" onRightPress={jest.fn()} />
    );

    expect(getByLabelText("Alle anzeigen")).toBeTruthy();
  });
});
