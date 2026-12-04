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
      <AppText style={styles.descriptionText}>
        <AppText bold onPress={onPress}>
          {username}{" "}
        </AppText>
        {description}
      </AppText>

      {timeAgo ? (
        <AppText type="caption" style={styles.timeAgo}>
          {timeAgo}
        </AppText>
      ) : null}
    </View>
  );
});
FeedItemFooter.displayName = "FeedItemFooter";

const getStyles = () =>
  StyleSheet.create({
    footer: {
      paddingHorizontal: Spacing.md,
      paddingBottom: Spacing.md
    },
    descriptionText: {
      fontSize: 14,
      lineHeight: 20
    },
    timeAgo: {
      fontSize: 12,
      marginTop: Spacing.xs
    }
  });

export default FeedItemFooter;
