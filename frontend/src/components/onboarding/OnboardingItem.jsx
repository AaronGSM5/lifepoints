import { useTranslation } from "react-i18next";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

import AppText from "../ui/AppText";

const OnboardingItem = ({ item }) => {
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const MyTheme = useAppTheme();
  return (
    <View style={[styles.slide, { width }]}>
      <View style={styles.imageContainer}>
        <AppText type="h1" style={{ fontSize: 80, lineHeight: 100 }}>
          {item.icon}
        </AppText>
      </View>

      <View style={styles.textContainer}>
        <AppText type="h1" style={styles.title}>
          {t(item.title)}
        </AppText>
        <AppText type="body" style={[styles.description, { color: MyTheme.textMuted }]}>
          {t(item.description)}
        </AppText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  slide: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.xl
  },
  imageContainer: {
    flex: 0.6,
    justifyContent: "center"
  },
  textContainer: {
    flex: 0.4,
    alignItems: "center",
    marginTop: Spacing.md
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.md
  },
  description: {
    textAlign: "center",
    lineHeight: 24
  }
});

export default OnboardingItem;
