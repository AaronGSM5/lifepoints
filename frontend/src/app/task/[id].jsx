import React, { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";

import { useStartTaskActivity } from "@/api/tasks/useStartTaskActivity";
import { useTasks } from "@/api/tasks/useTasks";
import { Icon } from "@/components/icons/Icon";
import DetailScreen from "@/components/layout/DetailScreen";
import AppBadge from "@/components/ui/AppBadge";
import AppButton from "@/components/ui/AppButton";
import AppImage from "@/components/ui/AppImage";
import AppText from "@/components/ui/AppText";
import HistoryCard from "@/components/ui/HistoryCard";
import LpPoints from "@/components/ui/LpPoints";
import SectionHeader from "@/components/ui/SectionHeader";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import useStore from "@/store/useStore";
import { formatHistoryDate } from "@/utils/dateHelpers";
import { triggerHaptic } from "@/utils/haptics";

export default function TaskDetailScreen() {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const activities = useStore((state) => state.activities);
  const trackTask = useStore((state) => state.trackTask);
  const completeTask = useStore((state) => state.completeTask);
  const { data: tasks, isLoading } = useTasks();
  const { mutate: startTask } = useStartTaskActivity();
  const task = useMemo(() => {
    if (!tasks?.data) return null;
    return tasks?.data.find((t) => String(t._id) === String(id));
  }, [tasks?.data, id]);

  const handleTrack = useCallback(() => {
    if (!task) return;
    trackTask(task);
    startTask(task._id);
    triggerHaptic("success");
    router.back();
  }, [task, trackTask, startTask, router]);

  const handleComplete = useCallback(() => {
    if (!task) return;
    const completed = completeTask(task);
    if (!completed) return;
    triggerHaptic("success");
    router.replace({
      pathname: "/task-completed",
      params: { title: completed.title, points: completed.lp, redirectUrl: "/(tabs)/tasks" }
    });
  }, [task, completeTask, router]);

  const taskTrackingHistory = useMemo(
    () => activities.filter((item) => String(item.taskId) === String(id)),
    [activities, id]
  );

  if (isLoading || !task) {
    return <DetailScreen isLoading={isLoading} isNotFound={!isLoading} notFoundTitle={t("Task not found")} />;
  }

  return (
    <DetailScreen
      heroHeight={400}
      hero={
        <AppImage
          source={task.image}
          fallbackSource={require("@/../public/assets/appIcons/icon.png")}
          variant={"fill"}
        />
      }
      footerStyle={styles.footer}
      footer={
        <>
          <AppButton
            title={task.isLocked ? t("Level up to unlock") : t("Track now")}
            size="lg"
            disabled={task.isLocked}
            style={{ flex: 1 }}
            onPress={handleTrack}
          />
          {!task.isLocked && (
            <AppButton
              variant="ghost"
              size="lg"
              icon={<Icon name={"checkmark"} size={28} color={MyTheme.primaryAccentText} />}
              accessibilityLabel={t("Complete task")}
              onPress={handleComplete}
            />
          )}
        </>
      }
    >
      <View style={styles.headerRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.badges}>
          {task.category?.map((c) => (
            <AppBadge key={c} label={c} />
          ))}
        </ScrollView>

        {task.isLocked && (
          <AppBadge
            label={t("LOCKED")}
            textStyle={{ fontSize: 10, color: MyTheme.muted }}
            style={{ backgroundColor: MyTheme.glas }}
          />
        )}
      </View>

      <View>
        <AppText type="h1">{t(task.title)}</AppText>
        <LpPoints points={task.lifepoints} size="large" />
      </View>

      <View>
        <SectionHeader title={t("Description")} />
        <AppText type="body" style={{ color: MyTheme.muted, lineHeight: 22 }}>
          {t(task.description)}
        </AppText>
      </View>

      <View>
        <SectionHeader title={t("History")} />
        {taskTrackingHistory?.length > 0 ? (
          taskTrackingHistory.map((item) => (
            <HistoryCard
              key={item.id}
              title={t("Tracked")}
              subtitle={() => formatHistoryDate(item.time)}
              points={item.points}
              type="earn"
              pointsSuffix="LP"
              iconNode={<Icon name="checkmark" size={16} color={MyTheme.primaryAccentText} />}
              containerStyle={{
                backgroundColor: MyTheme.glas,
                borderColor: MyTheme.glas,
                borderWidth: 1
              }}
              iconContainerStyle={{
                backgroundColor: MyTheme.glas,
                width: 32,
                height: 32,
                borderRadius: 16
              }}
            />
          ))
        ) : (
          <AppText type="body" style={{ color: MyTheme.muted }}>
            {t("No entries yet.")}
          </AppText>
        )}
      </View>
    </DetailScreen>
  );
}

const getStyles = () =>
  StyleSheet.create({
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    badges: {
      gap: Spacing.sm
    },
    footer: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    }
  });
