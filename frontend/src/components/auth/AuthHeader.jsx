import React, { memo, useMemo } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";

import AppImage from "../ui/AppImage";
import LpLogo from "../ui/LpLogo";

const AuthHeader = memo(({ title, subtitle, showImageLogo = false }) => {
  const { width } = useWindowDimensions();

  const logoDimensions = useMemo(() => {
    const maxLogoWidth = 330;
    const logoWidth = Math.min(width * 0.75, maxLogoWidth);
    const logoHeight = logoWidth / 3.75;
    return { width: logoWidth, height: logoHeight };
  }, [width]);

  return (
    <View style={styles.header}>
      <View style={styles.appIcon}>
        <LpLogo height={logoDimensions.height} width={logoDimensions.width} />
      </View>

      {showImageLogo ? (
          <AppImage
            source={require("@/../public/assets/lifepointsLogo.png")}
            style={styles.logoImage}
            contentFit="contain"
          />
      ) : (
        <AppText type="h1" style={styles.headerText}>
          {title}
        </AppText>
      )}

      <AppText type="caption" style={styles.subtitle}>
        {subtitle}
      </AppText>
    </View>
  );
});
AuthHeader.displayName = "AuthHeader";

const styles = StyleSheet.create({
  header: {
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
    alignItems: "center"
  },
  appIcon: {
    marginTop: Spacing.lg
  },
  headerText: {
    marginTop: Spacing.xs
  },
  subtitle: {
    marginTop: Spacing.sm,
    opacity: 0.7
  },
  logoImage: {
    width: 200,
    height: 60
  }
});

export default AuthHeader;
