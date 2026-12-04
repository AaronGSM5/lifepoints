import { memo, useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { Icon } from "../icons/Icon";
import AppText from "../ui/AppText";
import Avatar from "../ui/Avatar";
import LpPoints from "../ui/LpPoints";
import StatusBadge from "../ui/StatusBadge";

const FeedItemHeader = memo(
  ({ id, username, avatar, avatarName, badge, taskName, taskPoints, onPress, onTaskPress }) => {
    const MyTheme = useAppTheme();
    const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={username}>
            <View style={styles.headerUser}>
              <Animated.View style={styles.avatar} sharedTransitionTag={`avatar-${username}-${id}`}>
                <Avatar source={avatar} name={avatarName} />
              </Animated.View>
              {badge ? (
                <View style={styles.badge}>
                  <AppText bold style={styles.username}>
                    {username}
                  </AppText>
                  <StatusBadge id={badge} />
                </View>
              ) : (
                <AppText bold style={styles.username}>
                  {username}
                </AppText>
              )}
            </View>
          </Pressable>
        </View>
        {taskName && (
          <Pressable
            style={styles.taskRow}
            onPress={onTaskPress}
            disabled={!onTaskPress}
            accessibilityRole={onTaskPress ? "link" : undefined}
            accessibilityState={{ disabled: !onTaskPress }}
          >
            <Icon name="target" size={14} color={MyTheme.muted} />
            <AppText style={styles.taskText} numberOfLines={1}>
              {taskName}
              {typeof taskPoints === "number" && (
                <>
                  {" • "}
                  <LpPoints points={taskPoints} size="xs" />
                </>
              )}
            </AppText>
          </Pressable>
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
      borderColor: addOpacity(theme.primaryAccent, 0.6),
      borderRadius: Spacing.borderRadius.full,
      // gleiche Farbe wie der Rahmen, damit keine dunkle Haarlinie zwischen Rahmen und Bild entsteht
      backgroundColor: addOpacity(theme.primaryAccent, 0.6),
      justifyContent: "center",
      alignItems: "center"
    },
    username: {
      fontSize: 15
    },
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.xs
    },
    taskRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      gap: Spacing.sm,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderBottomColor: theme.glas,
      borderTopColor: theme.glas
    },
    taskText: {
      fontSize: 13,
      color: theme.muted,
      flexShrink: 1
    }
  });

export default FeedItemHeader;
