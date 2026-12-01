import React from "react";

import ScreenWrapper from "@/components/layout/ScreenWrapper";
import FriendsTab from "@/components/social/FriendsTab";

// Social zeigt Freunde (einseitiges Folgen)
const SocialScreen = () => (
  <ScreenWrapper variant="tab">
    <FriendsTab />
  </ScreenWrapper>
);

export default SocialScreen;
