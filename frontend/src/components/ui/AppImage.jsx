import React, { memo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Image } from "expo-image";

import { Duration } from "@/constants/Motion";
import { Radius } from "@/constants/Radius";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";

import AppSkeleton from "./AppSkeleton";
import { Icon } from "../icons/Icon";

const blurhash =
  "|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[";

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
    showSkeleton = true, // if false it shows blurhash
    fallbackSource,
    onImageError, // wird aufgerufen, wenn die Quelle nicht geladen werden kann
    alt, // Alternativtext für Screenreader; ohne alt gilt das Bild als dekorativ
    ...props
  }) => {
    const theme = useAppTheme();
    const [isLoading, setIsLoading] = useState(true);
    // Die Quelle, die nicht geladen werden konnte: ein Fehler gilt nur für sie, nicht für eine spätere neue Quelle
    const [failedSource, setFailedSource] = useState(null);
    const reduceMotion = useReducedMotion();

    const formattedSource = typeof source === "string" ? { uri: source } : source;
    const sourceKey = formattedSource?.uri ?? formattedSource ?? null;
    const hasError = failedSource !== null && failedSource === sourceKey;
    const finalSource = hasError && fallbackSource ? fallbackSource : formattedSource;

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
          style={StyleSheet.absoluteFillObject}
          source={finalSource}
          contentFit={contentFit}
          placeholder={blurhash}
          transition={reduceMotion ? 0 : Duration.normal}
          onLoadStart={() => setIsLoading(true)}
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setFailedSource(sourceKey);
            onImageError?.();
            setIsLoading(false);
          }}
          {...props}
        />

        {isLoading && !hasError && showSkeleton && (
          <View style={StyleSheet.absoluteFillObject}>
            <AppSkeleton height="100%" radius={skeletonRadius} />
          </View>
        )}

        {hasError && !fallbackSource && (
          <View style={[StyleSheet.absoluteFillObject, styles.errorContainer, { backgroundColor: theme.border }]}>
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
