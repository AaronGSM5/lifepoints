import { StyleSheet } from "react-native";

import { router } from "expo-router";

import { useJournal } from "@/api/runs/useRuns";
import JournalPreview from "@/components/journal/JournalPreview";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import AvatarRejectedNotice from "@/components/profile/AvatarRejectedNotice";
import ProfileHeader from "@/components/profile/ProfileHeader";
import AppButton from "@/components/ui/AppButton";
import { Spacing } from "@/constants/Spacing";
import { useProfileView } from "@/hooks/useProfileView";

export default function ProfileScreen() {
  const { data: profileData, isLoading } = useProfileView();
  // Journal aus GET /runs?status=done: nach Logout und auf jedem Gerät gleich
  const {
    entries: journalEntries,
    isLoading: isJournalLoading,
    isError: isJournalError,
    refetch: refetchJournal
  } = useJournal();

  return (
    <ScreenWrapper variant="tab" style={styles.sections}>
      <ProfileHeader isLoading={isLoading} isExternUser={false} profileData={profileData} />
      <AvatarRejectedNotice dismissible />

      <JournalPreview
        activities={journalEntries}
        isLoading={isJournalLoading}
        isError={isJournalError}
        onRetry={refetchJournal}
      />
      {/* Temporär: Vorschau der LP-Ladeanimation, vor dem Release entfernen */}
      <AppButton title="LP Loading Preview" variant="secondary" onPress={() => router.push("/loading-preview")} />
    </ScreenWrapper>
  );
}

// Sektionsabstände werden zentral hier gesteuert, nicht in den einzelnen Sektionen.
const styles = StyleSheet.create({
  sections: {
    gap: Spacing.xl
  }
});
