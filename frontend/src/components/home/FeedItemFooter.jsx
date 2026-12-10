import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { formatTimeAgo } from "@/utils/dateHelpers";

import AppText from "../ui/AppText";

const FeedItemFooter = memo(({ username, description, createdAt, now, onPress }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t, i18n } = useTranslation("home");
  const timeAgo = formatTimeAgo(createdAt, t, now, i18n?.language);
  return (
    <View style={styles.footer}>
      <AppText type="bodySmall">
        <AppText type="bodySmall" bold onPress={onPress}>
          {username}{" "}
        </AppText>
        {description}
      </AppText>

      {timeAgo ? (
        <AppText type="small" style={styles.timeAgo}>
          {timeAgo}
        </AppText>
      ) : null}
    </View>
  );
});
FeedItemFooter.displayName = "FeedItemFooter";

const getStyles = (theme) =>
  StyleSheet.create({
    footer: {
      paddingHorizontal: Spacing.md,
      paddingBottom: Spacing.md
    },
    timeAgo: {
      color: theme.textMuted,
      marginTop: Spacing.xs
    }
  });

export default FeedItemFooter;
