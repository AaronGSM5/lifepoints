import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { router } from "expo-router";

import AppText from "@/components/ui/AppText";
import EmptyView from "@/components/ui/EmptyView";
import HistoryCard from "@/components/ui/HistoryCard";
import SectionHeader from "@/components/ui/SectionHeader";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { formatTimeOrDate } from "@/utils/dateHelpers";

import JournalPreviewSkeleton from "./JournalPreviewSkeleton";

// isError: GET /runs?status=done ohne Daten fehlgeschlagen; onRetry lädt neu
const JournalPreview = ({ activities, isLoading, isError, onRetry, style }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("profile");

  const previewData = activities?.slice(0, 3) || [];
  const hasEntries = previewData.length > 0;

  if (isLoading) {
    const renderData = hasEntries ? previewData : [1, 2, 3];
    return (
      <View style={style}>
        <JournalPreviewSkeleton renderData={renderData} styles={styles} />
      </View>
    );
  }

  return (
    <View style={style}>
      <SectionHeader
        title={t("My Impact Journal")}
        icon={"journal"}
        rightLabel={hasEntries ? t("More") : undefined}
        onRightPress={hasEntries ? () => router.push("/journal") : undefined}
      />
      {isError && !hasEntries ? (
        <EmptyView
          icon="infoCircle"
          iconColor={MyTheme.error}
          iconSize={24}
          title={t("Could not load your journal")}
          description={t("Please check your internet connection and try again.")}
          actionTitle={t("Try again")}
          onAction={onRetry}
        />
      ) : hasEntries ? (
        <View style={styles.container}>
          {previewData.map((item, i) => (
            <HistoryCard
              key={item.id || i}
              title={item.title}
              time={formatTimeOrDate(item.time)}
              points={item.points}
              type={item.type}
              pointsSuffix="LP"
              iconNode={<AppText>✨</AppText>}
            />
          ))}
        </View>
      ) : (
        <EmptyView
          icon="calendar"
          iconColor={MyTheme.accent}
          iconSize={24}
          title={t("Your journal is still empty")}
          description={t("Complete your first task to fill this section.")}
          actionTitle={t("Browse tasks")}
          onAction={() => router.push("/tasks")}
        />
      )}
    </View>
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      gap: Spacing.sm
    },
    // Die folgenden Styles nutzt JournalPreviewSkeleton
    activityItem: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: Spacing.sm
    },
    iconCircle: {
      width: 40,
      height: 40,
      borderRadius: Radius.full,
      backgroundColor: theme.surfaceRaised,
      justifyContent: "center",
      alignItems: "center"
    },
    textContainer: {
      flex: 1,
      marginLeft: Spacing.md - 4
    }
  });

export default JournalPreview;
