import React, { memo } from "react";
import { View } from "react-native";

import { useMyProfile } from "@/api/profile/useMyProfile";

import AppSkeleton from "../ui/AppSkeleton";
import LpPoints from "../ui/LpPoints";

// LP im Toolbar, nur aus GET /me. Solange sie laden, ein Platzhalter statt „0“; ohne Daten (Fehler) nichts.
const ToolbarLp = memo(() => {
  const { data: myProfile, isLoading } = useMyProfile();

  if (myProfile?.lifepoints != null) return <LpPoints points={myProfile.lifepoints} />;
  if (isLoading) {
    return (
      <View testID="toolbar-lp-skeleton">
        <AppSkeleton width={72} height={24} />
      </View>
    );
  }
  return null;
});
ToolbarLp.displayName = "ToolbarLp";

export default ToolbarLp;
