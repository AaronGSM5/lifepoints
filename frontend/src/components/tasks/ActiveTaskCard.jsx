import React, { memo, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { router } from "expo-router";

import BaseCard from "@/components/ui/BaseCard";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";

import ActiveTaskHeader from "./ActiveTaskHeader";
import AppButton from "../ui/AppButton";
import AppSkeleton from "../ui/AppSkeleton";

const ActiveTaskCard = memo(
  ({
    id,
    title,
    icon,
    progress = 0,
    isLoading,
    onAction,
    initialExpanded = false,
    style
  }) => {
    const { t } = useTranslation("tasks");
    const [isExpanded, setIsExpanded] = useState(initialExpanded);

    const handleGoToTask = useCallback(() => {
      router.push(`/task/${id}`);
    }, [id]);

    if (isLoading) {
      return <AppSkeleton height={70} radius={Radius.lg} />;
    }

    return (
      <BaseCard style={[styles.card, style]}>
        <ActiveTaskHeader
          title={title}
          icon={icon}
          progress={progress}
          isExpanded={isExpanded}
          setIsExpanded={setIsExpanded}
          onAction={onAction}
        />
        {isExpanded && (
          <View style={styles.footer}>
            <AppButton title={t("Go to Task")} variant={"ghost"} onPress={handleGoToTask} size={"sm"} />
            <AppButton title={t("Finish")} onPress={onAction} />
          </View>
        )}
      </BaseCard>
    );
  }
);
ActiveTaskCard.displayName = "ActiveTaskCard";

const styles = StyleSheet.create({
  card: {
    overflow: "hidden"
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: Spacing.md
  }
});

export default ActiveTaskCard;
