import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

import { Icon } from "../icons/Icon";
import AppText from "../ui/AppText";

// Like + Zahl links, Teilen rechts
const FeedItemActionBar = memo(({ handleLike, handleShare, isLiked, likesCount }) => {
  const MyTheme = useAppTheme();
  const { t: tc } = useTranslation("common");
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const likesLabel = `${likesCount} ${likesCount === 1 ? "Like" : "Likes"}`;

  return (
    <View style={styles.actionBar}>
      <View style={styles.actionLeft}>
        <Pressable
          onPress={handleLike}
          style={styles.likeButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`${isLiked ? tc("Remove like") : tc("Like")}, ${likesLabel}`}
          accessibilityState={{ selected: isLiked }}
        >
          <Icon outline={!isLiked} name="heart" color={isLiked ? MyTheme.accent : undefined} />
          <AppText bold style={styles.likesCount}>
            {likesCount}
          </AppText>
        </Pressable>
      </View>

      <View style={styles.actionRight}>
        <Icon name="forwardShare" onPress={handleShare} accessibilityLabel={tc("Share")} />
      </View>
    </View>
  );
});
FeedItemActionBar.displayName = "FeedItemActionBar";

const getStyles = () =>
  StyleSheet.create({
    actionBar: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      marginTop: 2
    },
    actionLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.lg
    },
    likeButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    likesCount: {
      fontSize: 14
    },
    actionRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.lg
    }
  });

export default FeedItemActionBar;
