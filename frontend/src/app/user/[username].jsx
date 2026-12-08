import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet } from "react-native";

import { useLocalSearchParams } from "expo-router";

import ScreenWrapper from "@/components/layout/ScreenWrapper";
import ProfileHeader from "@/components/profile/ProfileHeader";
import { Spacing } from "@/constants/Spacing";
import { publicProfiles } from "@/mocks/PublicProfile";
import { DEBUG_FORCE_LOADING } from "@/utils/debugForceLoading";

export default function PublicProfileScreen() {
  const { username, sourceId } = useLocalSearchParams();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  const activePublicProfile = useMemo(
    () => publicProfiles.find((profile) => profile.username === username),
    [username]
  );

  return (
    <ScreenWrapper variant="stack" style={styles.sections}>
      <ProfileHeader isLoading={DEBUG_FORCE_LOADING || isLoading} isExternUser sourceId={sourceId} profileData={activePublicProfile} />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  // Gleiche Sektionsabstände wie im eigenen Profil (xl), zentral über gap
  sections: {
    gap: Spacing.xl
  }
});
