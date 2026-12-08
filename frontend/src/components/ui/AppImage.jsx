import React, { memo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Image } from "expo-image";

import { Duration } from "@/constants/Motion";
import { Radius } from "@/constants/Radius";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { DEBUG_FORCE_LOADING } from "@/utils/debugForceLoading";

import AppSkeleton from "./AppSkeleton";
import { Icon } from "../icons/Icon";

const VARIANT_STYLES = {
  avatarSmall: { width: 36, height: 36, borderRadius: Radius.full },
  avatarMedium: { width: 40, height: 40, borderRadius: Radius.full },
  avatarBig: { width: 120, height: 120, borderRadius: Radius.full },
  communityBanner: { width: "100%", height: 180 },
  fill: { flex: 1, width: "100%", height: "100%" },
  lootGameTrigger: { width: 90, height: 90 },
  custom: {}
};

const AppImage = memo(
  ({
    source,
    style,
    contentFit = "cover",
    variant = "custom", // "avatarSmall", "feed", "hero", "custom"
    showSkeleton = true, // false: während des Ladens nur der Hintergrund des Containers
    fallbackSource,
    alt, // Alternativtext für Screenreader; ohne alt gilt das Bild als dekorativ
    ...props
  }) => {
    const theme = useAppTheme();
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    const reduceMotion = useReducedMotion();

    const formattedSource = typeof source === "string" ? { uri: source } : source;
    // TEMPORÄR: ohne Quelle lädt nichts, der Skeleton bleibt stehen
    const finalSource = DEBUG_FORCE_LOADING ? null : hasError && fallbackSource ? fallbackSource : formattedSource;

    const variantStyles = VARIANT_STYLES[variant] || {};
    const combinedStyle = StyleSheet.flatten([styles.base, variantStyles, style]);
    const skeletonRadius = combinedStyle.borderRadius || 0;

    return (
      <View
        style={combinedStyle}
        accessible={Boolean(alt)}
        accessibilityRole={alt ? "image" : undefined}
        accessibilityLabel={alt}
        importantForAccessibility={alt ? "yes" : "no-hide-descendants"}
        accessibilityElementsHidden={!alt}
      >
        <Image
          style={StyleSheet.absoluteFill}
          source={finalSource}
          contentFit={contentFit}
          transition={reduceMotion ? 0 : Duration.normal}
          onLoadStart={() => setIsLoading(true)}
          onLoad={() => !DEBUG_FORCE_LOADING && setIsLoading(false)}
          onError={() => {
            if (DEBUG_FORCE_LOADING) return;
            setHasError(true);
            setIsLoading(false);
          }}
          {...props}
        />

        {isLoading && !hasError && showSkeleton && (
          <View style={StyleSheet.absoluteFill}>
            <AppSkeleton height="100%" radius={skeletonRadius} />
          </View>
        )}

        {hasError && !fallbackSource && (
          <View style={[StyleSheet.absoluteFill, styles.errorContainer, { backgroundColor: theme.border }]}>
            <Icon name={"fileDamage"} />
          </View>
        )}
      </View>
    );
  }
);

AppImage.displayName = "AppImage";

const styles = StyleSheet.create({
  base: {
    overflow: "hidden",
    position: "relative",
    backgroundColor: "transparent"
  },
  errorContainer: {
    justifyContent: "center",
    alignItems: "center"
  }
});

export default AppImage;
