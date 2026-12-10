import React, { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AppButton from "@/components/ui/AppButton";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

// Screen 2: jeder Button postet sofort mit seiner Sichtbarkeit ("friends" | "public").
// loadingVisibility: Sichtbarkeit, die gerade gepostet wird; dann sind beide Buttons gesperrt.
const ShareButtons = memo(({ onShare, loadingVisibility = null, style }) => {
  const MyTheme = useAppTheme();
  const { t } = useTranslation("post");
  const isBusy = loadingVisibility !== null;
  const styles = useMemo(() => getStyles(), []);

  return (
    <View style={[styles.row, style]}>
      <AppButton
        title={t("Friends")}
        icon={<Icon name="social" size={20} color={isBusy ? MyTheme.textMuted : MyTheme.accent} />}
        variant="outline"
        size="lg"
        style={styles.button}
        loading={loadingVisibility === "friends"}
        disabled={isBusy}
        onPress={() => onShare("friends")}
      />
      <AppButton
        title={t("Public")}
        icon={<Icon name="globe" size={20} color={isBusy ? MyTheme.textMuted : MyTheme.textOnAccent} />}
        variant="primary"
        size="lg"
        style={styles.button}
        loading={loadingVisibility === "public"}
        disabled={isBusy}
        onPress={() => onShare("public")}
      />
    </View>
  );
});
ShareButtons.displayName = "ShareButtons";

export default ShareButtons;

const getStyles = () =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      gap: Spacing.sm
    },
    button: {
      flex: 1
    }
  });
