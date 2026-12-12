import { memo, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import AppPressable from "@/components/ui/AppPressable";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { Icon } from "../icons/Icon";
import AppText from "../ui/AppText";
import Avatar from "../ui/Avatar";
import LpPoints from "../ui/LpPoints";

const FeedItemHeader = memo(
  ({ id, username, avatar, avatarName, taskName, taskPoints, onPress, onTaskPress }) => {
    const MyTheme = useAppTheme();
    const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
    const userInfo = (
      <View style={styles.headerUser}>
        <Animated.View style={styles.avatar} sharedTransitionTag={`avatar-${username}-${id}`}>
          <Avatar source={avatar} name={avatarName} />
        </Animated.View>
        <AppText bold>{username}</AppText>
      </View>
    );
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          {onPress ? (
            <AppPressable onPress={onPress} accessibilityLabel={username}>
              {userInfo}
            </AppPressable>
          ) : (
            // Nicht drückbar (eigener Post): kein Pressable, damit Screenreader weder Button noch „deaktiviert“ ansagen
            <View accessible accessibilityLabel={username}>
              {userInfo}
            </View>
          )}
        </View>
        {taskName && (
          <AppPressable
            style={styles.taskRow}
            onPress={onTaskPress}
            disabled={!onTaskPress}
            accessibilityRole={onTaskPress ? "link" : undefined}
            accessibilityState={{ disabled: !onTaskPress }}
          >
            <Icon name="target" size={14} color={MyTheme.textMuted} />
            <AppText type="caption" style={styles.taskText} numberOfLines={1}>
              {taskName}
              {typeof taskPoints === "number" && (
                <>
                  {" • "}
                  <LpPoints points={taskPoints} size="xs" />
                </>
              )}
            </AppText>
          </AppPressable>
        )}
      </View>
    );
  }
);
FeedItemHeader.displayName = "FeedItemHeader";

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flexDirection: "column"
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm + 2
    },
    headerUser: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12
    },
    // Rahmen liegt außen am Avatar an; ohne feste Größe wird das 40px-Bild nicht von der Border beschnitten
    avatar: {
      borderWidth: 1,
      borderColor: addOpacity(theme.accent, 0.6),
      borderRadius: Radius.full,
      // gleiche Farbe wie der Rahmen, damit keine dunkle Haarlinie zwischen Rahmen und Bild entsteht
      backgroundColor: addOpacity(theme.accent, 0.6),
      justifyContent: "center",
      alignItems: "center"
    },
    taskRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      gap: Spacing.sm,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderBottomColor: theme.glass,
      borderTopColor: theme.glass
    },
    taskText: {
      flexShrink: 1
    }
  });

export default FeedItemHeader;
