import { StyleSheet } from "react-native";

import JournalPreview from "@/components/journal/JournalPreview";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import ProfileHeader from "@/components/profile/ProfileHeader";
import { Spacing } from "@/constants/Spacing";
import { useProfileView } from "@/hooks/useProfileView";

export default function ProfileScreen() {
  const { data: profileData, isLoading } = useProfileView();

  return (
    <ScreenWrapper variant="tab" style={styles.sections}>
      <ProfileHeader isLoading={isLoading} isExternUser={false} profileData={profileData} />

      <JournalPreview activities={profileData?.activities} isLoading={isLoading} />
    </ScreenWrapper>
  );
}

// Sektionsabstände werden zentral hier gesteuert, nicht in den einzelnen Sektionen.
const styles = StyleSheet.create({
  sections: {
    gap: Spacing.xl
  }
});
