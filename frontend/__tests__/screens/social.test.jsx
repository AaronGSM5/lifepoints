import { render, screen } from "@testing-library/react-native";

import SocialScreen from "@/app/(tabs)/social";

jest.mock("@/components/layout/ScreenWrapper", () => {
  const { View } = require("react-native");
  return function ScreenWrapper({ children }) {
    return <View testID="screen-wrapper">{children}</View>;
  };
});

jest.mock("@/components/social/FriendsTab", () => {
  const { View } = require("react-native");
  return function FriendsTab() {
    return <View testID="friends-tab" />;
  };
});

describe("SocialScreen", () => {
  it("should render the friends view", async () => {
    await render(<SocialScreen />);

    expect(screen.getByTestId("screen-wrapper")).toBeTruthy();
    expect(screen.getByTestId("friends-tab")).toBeTruthy();
  });
});
