import React, { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SectionList, StyleSheet, View } from "react-native";

import { router } from "expo-router";

import { useJournal } from "@/api/runs/useRuns";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import AppLoadingSpinner from "@/components/ui/AppLoadingSpinner";
import AppText from "@/components/ui/AppText";
import EmptyView from "@/components/ui/EmptyView";
import HistoryCard from "@/components/ui/HistoryCard";
import ScreenTitle from "@/components/ui/ScreenTitle";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { groupDataByDate } from "@/utils/dateHelpers";

const ItemSeparator = () => <View style={{ height: Spacing.sm }} />;

const JournalPage = () => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("profile");
  // GET /runs?status=done, seitenweise: beim Scrollen ans Ende die nächste Seite laden
  const {
    entries: activities,
    data,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage
  } = useJournal();

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const groupedActivities = useMemo(() => {
    if (!activities?.length) return [];

    const processedActivities = [...activities]
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .map((item) => ({
        ...item,
        formattedTime: new Date(item.time).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit"
        })
      }));
    return groupDataByDate(processedActivities, "time", t);
  }, [activities, t]);

  const renderItem = useCallback(
    ({ item }) => (
      <HistoryCard
        title={item.title}
        rightSubtitle={item.formattedTime}
        points={item.points}
        type={item.type}
        pointsSuffix="LP"
        iconNode={<AppText>✨</AppText>}
        iconContainerStyle={styles.iconContainer}
      />
    ),
    [styles.iconContainer]
  );

  const renderSectionHeader = useCallback(
    ({ section: { title } }) => (
      <View style={styles.sectionHeader}>
        <AppText type="body" bold style={{ color: MyTheme.textMuted }}>
          {title}
        </AppText>
      </View>
    ),
    [MyTheme.textMuted, styles.sectionHeader]
  );

  if (isLoading) {
    return (
      <ScreenWrapper variant="stack" scrollable={false} style={styles.wrapper}>
        <ScreenTitle title={t("My Impact Journal")} />
        <View style={styles.centerContent}>
          <AppLoadingSpinner />
        </View>
      </ScreenWrapper>
    );
  }

  // Keine Seite geladen und Fehler: nicht „Noch nichts erledigt“ zeigen
  if (isError && !data) {
    return (
      <ScreenWrapper variant="stack" scrollable={false} style={styles.wrapper}>
        <ScreenTitle title={t("My Impact Journal")} />
        <View style={styles.centerContent}>
          <EmptyView
            icon="infoCircle"
            iconColor={MyTheme.error}
            title={t("Could not load your journal")}
            description={t("Please check your internet connection and try again.")}
            actionTitle={t("Try again")}
            onAction={refetch}
          />
        </View>
      </ScreenWrapper>
    );
  }

  if (!activities?.length) {
    return (
      <ScreenWrapper variant="stack" scrollable={false} style={styles.wrapper}>
        <ScreenTitle title={t("My Impact Journal")} />
        <View style={styles.centerContent}>
          <EmptyView
            icon="calendar"
            title={t("No activity recorded")}
            description={t("Your past achievements will appear here once you completed tasks regularly.")}
            actionTitle={t("View tasks")}
            onAction={() => router.push("/tasks")}
          />
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="stack" scrollable={false} style={styles.wrapper}>
      <ScreenTitle title={t("My Impact Journal")} />
      <SectionList
        testID="journal-list"
        sections={groupedActivities}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        ItemSeparatorComponent={ItemSeparator}
        showsVerticalScrollIndicator={false}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        ListFooterComponent={isFetchingNextPage ? <AppLoadingSpinner /> : null}
      />
    </ScreenWrapper>
  );
};

const getStyles = () =>
  StyleSheet.create({
    wrapper: {
      flex: 1
    },
    sectionHeader: {
      paddingBottom: Spacing.sm,
      backgroundColor: "transparent",
      marginTop: Spacing.md
    },
    iconContainer: {
      width: 46,
      height: 46,
      borderRadius: Radius.full
    },
    centerContent: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: Spacing.xl
    }
  });

export default JournalPage;
