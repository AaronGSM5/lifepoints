import React, { forwardRef, memo } from "react";
import { Pressable } from "react-native";

import { Press } from "@/constants/Motion";
import { useAppTheme } from "@/hooks/useAppTheme";

/**
 * Einheitliche Basis für alles Drückbare, das kein AppButton, BaseCard oder AppIconButton ist.
 * feedback:
 * - "opacity" (Default): abdunkeln beim Drücken (Zeilen, Links, Icons, Avatare)
 * - "highlight": Glas-Hinterlegung beim Drücken (Listenzeilen wie in den Settings)
 * - "none": keine Rückmeldung (Hintergründe von Modals, Flächen mit eigener Animation)
 * Wie ein deaktiviertes Element aussieht, legt die jeweilige Komponente fest.
 */
const AppPressable = memo(
  forwardRef(
    (
      { feedback = "opacity", disabled = false, style, accessibilityRole = "button", accessibilityState, ...rest },
      ref
    ) => {
      const MyTheme = useAppTheme();

      return (
        <Pressable
          ref={ref}
          disabled={disabled}
          accessibilityRole={accessibilityRole}
          accessibilityState={{ disabled, ...accessibilityState }}
          style={(state) => [
            typeof style === "function" ? style(state) : style,
            state.pressed && feedback === "opacity" && { opacity: Press.opacity },
            state.pressed && feedback === "highlight" && { backgroundColor: MyTheme.glass }
          ]}
          {...rest}
        />
      );
    }
  )
);
AppPressable.displayName = "AppPressable";

export default AppPressable;
