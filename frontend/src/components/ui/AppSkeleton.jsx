import React, { memo } from "react";
import { View } from "react-native";

import { Skeleton } from "moti/skeleton";

import { Duration } from "@/constants/Motion";
import { Radius } from "@/constants/Radius";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const AppSkeleton = memo(({ width = "100%", height, radius = Radius.sm, ...props }) => {
  const MyTheme = useAppTheme();
  const reduceMotion = useReducedMotion();

  // Mit "Bewegung reduzieren" eine ruhige Fläche statt des Pulses
  if (reduceMotion) {
    return (
      <View
        style={{
          width,
          height,
          borderRadius: radius === "round" ? Radius.full : radius,
          backgroundColor: MyTheme.surfaceRaised
        }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    );
  }

  return (
    <Skeleton
      colorMode="dark"
      transition={{ type: "timing", duration: Duration.pulse }}
      width={width}
      height={height}
      radius={radius}
      {...props}
    />
  );
});
AppSkeleton.displayName = "AppSkeleton";

export default AppSkeleton;
