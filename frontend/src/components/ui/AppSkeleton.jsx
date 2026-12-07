import React, { memo } from "react";

import { Skeleton } from "moti/skeleton";

const AppSkeleton = memo(({ width = "100%", height, radius = 8, ...props }) => {
  return (
    <Skeleton
      colorMode="dark"
      transition={{ type: "timing", duration: 1500 }}
      width={width}
      height={height}
      radius={radius}
      {...props}
    />
  );
});
AppSkeleton.displayName = "AppSkeleton";

export default AppSkeleton;
