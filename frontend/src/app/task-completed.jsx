import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";

import { useCompletionReward } from "@/api/runs/useCompletionReward";
import { Icon } from "@/components/icons/Icon";
import ScreenFooter from "@/components/layout/ScreenFooter";
import AnimatedLpReward from "@/components/ui/AnimatedLpReward";
import AppButton from "@/components/ui/AppButton";
import AppSkeleton from "@/components/ui/AppSkeleton";
import AppText from "@/components/ui/AppText";
import BaseBottomSheet from "@/components/ui/BaseBottomSheet";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

export default function TaskCompletedScreen() {
  const router = useRouter();
  const MyTheme = useAppTheme();
  const { t } = useTranslation();

  const { title = t("Task Complete!"), completionRef, redirectUrl = "/(tabs)/tasks" } = useLocalSearchParams();
  // Gutgeschriebene LP aus der Antwort des Servers (inkl. Bonus beim ersten Abschluss), nicht die Basispunkte
  const reward = useCompletionReward(completionRef);

  const [isSheetVisible, setIsSheetVisible] = useState(true);

  const handleCloseIntent = () => {
    setIsSheetVisible(false);
  };

  const handleAnimationComplete = () => {
    router.replace(redirectUrl);
  };

  return (
    <BaseBottomSheet
      isVisible={isSheetVisible}
      onClose={handleCloseIntent}
      onAnimationComplete={handleAnimationComplete}
    >
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={[styles.iconWrapper, { backgroundColor: addOpacity(MyTheme.success, 0.15) }]}>
            <Icon name="checkmark" size={40} color={MyTheme.success} />
          </View>

          <AppText type="h1" style={styles.title}>
            {t("Task Complete!")}
          </AppText>

          <AppText type="title" style={styles.title}>
            {title}
          </AppText>
          {/* Server antwortet noch: Platzhalter. Fehler: keine Punkte anzeigen, der Server hat nichts vergeben. */}
          {reward?.status === "pending" && (
            <View testID="reward-skeleton" style={styles.rewardSkeleton}>
              <AppSkeleton width={96} height={35} />
            </View>
          )}
          {reward?.status === "success" && reward.lifepoints != null && (
            <AnimatedLpReward points={reward.lifepoints} />
          )}
        </View>
        <ScreenFooter>
          <AppButton title={t("Continue")} onPress={handleCloseIntent} />
        </ScreenFooter>
      </View>
    </BaseBottomSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between"
  },
  content: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: Spacing.md
  },
  iconWrapper: {
    width: 80,
    height: 80,
    borderRadius: Radius.full,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.sm
  },
  rewardSkeleton: {
    alignItems: "center"
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    borderWidth: 1
  }
  // footer: {
  //   width: "100%",
  //   marginTop: Spacing.md
  // },
  // button: {
  //   width: "100%"
  // }
});
