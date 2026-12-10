import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppState, ScrollView, StyleSheet } from "react-native";

import { groupQuestsByPeriod } from "@/api/quests/questsMappers";
import { useClaimQuest, useQuests } from "@/api/quests/useQuests";
import FormError from "@/components/auth/FormError";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { triggerHaptic } from "@/utils/haptics";

import NavigationRow from "./NavigationRow";
import QuestItem from "./QuestItem";
import AppLoadingSpinner from "../ui/AppLoadingSpinner";
import BaseBottomSheet from "../ui/BaseBottomSheet";
import EmptyView from "../ui/EmptyView";

// Diese Fehler beim Einlösen zeigen nur einen veralteten Stand: nach dem Nachladen zeigt die Liste den Stand des Servers
const STALE_CLAIM_ERRORS = new Set(["quest_already_claimed", "quest_not_completed", "quest_not_found"]);

const TAB_KEYS = ["today", "week"];

// Quests mit Fortschritt aus GET /quests; Zeitraum und Reset bestimmt der Server (Kalender des Users).
// Geladen wird erst beim Öffnen und bei jedem Öffnen neu, damit ein Tages- oder Wochenwechsel sichtbar wird;
// ebenso, wenn die App bei offenem Modal aus dem Hintergrund zurückkommt.
const QuestModal = ({ visible, onClose }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("home");
  const [activeIndex, setActiveIndex] = useState(0);
  const [claimError, setClaimError] = useState(null);
  const tabLabels = [t("Today"), t("This Week")];

  const { data, isError, refetch } = useQuests({ enabled: visible });
  const { mutate: claimQuest, isPending: isClaiming, variables: claimingQuestId } = useClaimQuest();

  useEffect(() => {
    if (!visible) setClaimError(null);
  }, [visible]);

  // Auf dem Gerät bleibt das Modal offen, während die App im Hintergrund liegt; dazwischen kann ein Tages- oder
  // Wochenwechsel liegen. Beim Zurückkommen neu laden (cancelRefetch: false hängt sich an einen laufenden Request an).
  useEffect(() => {
    if (!visible) return undefined;
    let previousState = AppState.currentState;
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (previousState !== "active" && nextState === "active") refetch({ cancelRefetch: false });
      previousState = nextState;
    });
    return () => subscription.remove();
  }, [visible, refetch]);

  const quests = useMemo(() => groupQuestsByPeriod(data)[TAB_KEYS[activeIndex]], [data, activeIndex]);

  const handleTabChange = useCallback((index) => {
    setClaimError(null);
    setActiveIndex(index);
  }, []);

  const handleQuestPress = useCallback(
    (quest) => {
      if (quest.completed && !quest.collected) {
        if (isClaiming) return;
        setClaimError(null);
        claimQuest(quest.id, {
          onSuccess: () => triggerHaptic("success"),
          onError: (error) => {
            console.error("Quest konnte nicht eingelöst werden:", error?.code || error?.message);
            if (!STALE_CLAIM_ERRORS.has(error?.code)) {
              setClaimError(t("The reward could not be claimed. Please try again."));
            }
          }
        });
        return;
      }
      onClose();
    },
    [claimQuest, isClaiming, onClose, t]
  );

  const renderContent = () => {
    if (!data && isError) {
      return (
        <EmptyView
          icon="infoCircle"
          iconColor={MyTheme.error}
          title={t("Could not load challenges")}
          description={t("Please check your internet connection and try again.")}
          actionTitle={t("Try again")}
          onAction={refetch}
        />
      );
    }
    if (!data) {
      return <AppLoadingSpinner centered style={styles.spinner} />;
    }
    return quests.map((quest) => (
      <QuestItem
        key={quest.id}
        quest={quest}
        isClaiming={isClaiming && claimingQuestId === quest.id}
        onStart={() => handleQuestPress(quest)}
      />
    ));
  };

  return (
    <BaseBottomSheet isVisible={visible} onClose={onClose} title={t("Challenges")} containerStyle={styles.bottomSheet}>
      <NavigationRow tabs={tabLabels} activeIndex={activeIndex} onTabChange={handleTabChange} />

      <ScrollView style={styles.list} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <FormError message={claimError} />
        {renderContent()}
      </ScrollView>
    </BaseBottomSheet>
  );
};

const getStyles = () =>
  StyleSheet.create({
    list: {
      flex: 1,
      paddingHorizontal: Spacing.lg,
      paddingTop: Spacing.xl
    },
    scrollContent: {
      paddingBottom: Spacing.xl,
      gap: Spacing.md
    },
    spinner: {
      paddingVertical: Spacing.xl
    },
    bottomSheet: {
      height: "80%"
    }
  });

export default QuestModal;
