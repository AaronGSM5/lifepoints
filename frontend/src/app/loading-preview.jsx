import React from "react";
import { StyleSheet, View } from "react-native";

import ScreenWrapper from "@/components/layout/ScreenWrapper";
import LpLoadingAnimation from "@/components/ui/LpLoadingAnimation";
import ScreenTitle from "@/components/ui/ScreenTitle";
import { Spacing } from "@/constants/Spacing";

// Temporäre Vorschau zum Begutachten der LP-Ladeanimation (Web: /loading-preview). Vor dem Release entfernen.
const LoadingPreviewPage = () => (
  <ScreenWrapper variant="stack" scrollable={false}>
    <ScreenTitle title="LP Loading" />
    <View style={styles.center}>
      <LpLoadingAnimation size={Spacing.xl * 6} />
    </View>
  </ScreenWrapper>
);

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" }
});

export default LoadingPreviewPage;
