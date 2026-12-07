import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

const SlidePaginator = ({ data, currentIndex }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  return (
    <View style={styles.dotContainer}>
      {data.map((_, index) => (
        <View key={index.toString()} style={[styles.dot, currentIndex === index && styles.activeDot]} />
      ))}
    </View>
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    dotContainer: {
      flexDirection: "row",
      justifyContent: "center",
      marginBottom: Spacing.xl
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: Radius.full,
      backgroundColor: theme.textMuted,
      marginHorizontal: 4
    },
    activeDot: {
      backgroundColor: theme.surface,
      width: 20
    }
  });

export default SlidePaginator;
