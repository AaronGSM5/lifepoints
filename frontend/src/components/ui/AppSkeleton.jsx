import React, { memo } from "react";

import { Skeleton } from "moti/skeleton";

import { Duration } from "@/constants/Motion";
import { Radius } from "@/constants/Radius";

const AppSkeleton = memo(({ width = "100%", height, radius = Radius.sm, ...props }) => {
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
