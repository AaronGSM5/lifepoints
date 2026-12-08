// TEMPORÄR: Galerie aller Lade-Skeletons in ihren echten Komponenten (nur Entwicklung).
// Aufruf in Expo Go per Deep-Link …/--/dev-skeletons. Vor dem Merge zusammen mit den TEMP-Commits entfernen.
import { StyleSheet, View } from "react-native";

import { Redirect } from "expo-router";

import FeedImageContainer from "@/components/home/FeedImageContainer";
import FeedItem from "@/components/home/FeedItem";
import JournalPreview from "@/components/journal/JournalPreview";
import DetailScreen from "@/components/layout/DetailScreen";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import LevelProgress from "@/components/LevelProgress";
import ProfileHeader from "@/components/profile/ProfileHeader";
import EditProfileSkeleton from "@/components/settings/edit-profile-skeleton";
import ActiveTaskCard from "@/components/tasks/ActiveTaskCard";
import TaskItem from "@/components/tasks/TaskItem";
import AppText from "@/components/ui/AppText";
import Avatar from "@/components/ui/Avatar";
import CategoryButtons from "@/components/ui/CategoryButtons";
import SectionHeader from "@/components/ui/SectionHeader";
import StatCard from "@/components/ui/StatCard";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

const NEVER_LOADS = { debugNeverLoad: true };

const Section = ({ title, children }) => {
  const MyTheme = useAppTheme();
  return (
    <View style={styles.section}>
      <AppText type="caption" style={{ color: MyTheme.accent }}>
        {title}
      </AppText>
      {children}
    </View>
  );
};

export default function DevSkeletons() {
  if (!__DEV__) return <Redirect href="/(tabs)/home" />;

  return (
    <ScreenWrapper variant="stack">
      <View style={styles.list}>
        <Section title="Home › FeedItem">
          <FeedItem isLoading />
        </Section>

        <Section title="AppImage › Feed-Bild">
          <FeedImageContainer image={NEVER_LOADS} />
        </Section>

        <Section title="AppImage › Avatar small / medium / big">
          <View style={styles.row}>
            <Avatar source={NEVER_LOADS} size="small" />
            <Avatar source={NEVER_LOADS} size="medium" />
            <Avatar source={NEVER_LOADS} size="big" />
          </View>
        </Section>

        <Section title="Profil › ProfileHeader">
          <ProfileHeader isLoading isExternUser={false} />
        </Section>

        <Section title="Profil › LevelProgress">
          <LevelProgress isLoading currentXp={0} maxXp={100} />
        </Section>

        <Section title="Profil › JournalPreview">
          <JournalPreview isLoading />
        </Section>

        <Section title="Tasks › ActiveTaskCard (Today)">
          <ActiveTaskCard isLoading />
        </Section>

        <Section title="Tasks › SectionHeader + TaskItem (Catalog)">
          <SectionHeader title="Catalog" isLoading />
          <TaskItem isLoading />
          <TaskItem isLoading />
        </Section>

        <Section title="Einstellungen › Profil bearbeiten">
          <EditProfileSkeleton styles={styles} />
        </Section>

        <Section title="Task-Detail › DetailScreen">
          <View style={styles.detailFrame}>
            <DetailScreen isLoading />
          </View>
        </Section>

        <Section title="Nicht im App-Code verwendet › StatCard, CategoryButtons">
          <StatCard isLoading />
          <CategoryButtons isLoading />
        </Section>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.xl },
  section: { gap: Spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  // wie in src/app/setting/edit-profile.jsx
  inputSkeleton: { marginBottom: Spacing.md },
  detailFrame: { height: 560, overflow: "hidden" }
});
