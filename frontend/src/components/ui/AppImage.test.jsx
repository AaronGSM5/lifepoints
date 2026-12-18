import { act, render } from "@testing-library/react-native";

import AppImage from "@/components/ui/AppImage";

let mockImageProps;
jest.mock("expo-image", () => ({
  Image: (props) => {
    mockImageProps = props;
    return null;
  }
}));

jest.mock("@/components/icons/Icon", () => ({
  Icon: ({ name }) => {
    const { Text } = require("react-native");
    return <Text>{`icon:${name}`}</Text>;
  }
}));

describe("AppImage", () => {
  it("shows the damaged-file icon when the image fails to load", async () => {
    const { getByText } = await render(<AppImage source="file://kaputt.jpg" />);

    await act(async () => mockImageProps.onError());

    expect(getByText("icon:fileDamage", { includeHiddenElements: true })).toBeTruthy();
  });

  it("clears the error as soon as a different source is shown", async () => {
    const { queryByText, rerender } = await render(<AppImage source="file://kaputt.jpg" />);
    await act(async () => mockImageProps.onError());

    await rerender(<AppImage source="https://cdn/neu.webp" />);

    expect(queryByText("icon:fileDamage", { includeHiddenElements: true })).toBeNull();
  });

  // Ein fester Platzhalter zeigt hinter jedem Bild denselben Schleier; als blanker String lädt expo-image ihn sogar als URL
  it("passes no placeholder to expo-image while loading", async () => {
    await render(<AppImage source="https://cdn/bild.webp" />);

    expect(mockImageProps.placeholder).toBeUndefined();
  });
});
