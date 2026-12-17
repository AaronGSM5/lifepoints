import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";

import { Radius } from "@/constants/Radius";
import { Shadows } from "@/constants/Shadows";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";

import NavbarItem from "./NavbarItem";

// Glaslagen der Navbar: Aufhellung (Textfarbe) und Abdunklung (Schattenfarbe) mit geringer Deckkraft
const glassLayers = (theme) => ({
  light: (opacity) => addOpacity(theme.text, opacity),
  dark: (opacity) => addOpacity(theme.shadow, opacity)
});

// Ab expo-router 58 bekommt eine eigene Tab-Leiste kein `navigation` mehr, sondern `emitter` und `navigateToTab`
export default function Navbar({ state, emitter, navigateToTab }) {
  const insets = useSafeAreaInsets();
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { light, dark } = glassLayers(MyTheme);

  const orderedRoutes = [...state.routes].sort((a, b) => {
    const order = ["home", "tasks", "social", "profile"];
    return order.indexOf(a.name) - order.indexOf(b.name);
  });

  const navbarBottomSpace = insets.bottom > 0 ? insets.bottom + 10 : 25;

  return (
    <View
      style={[
        styles.shadowContainer,
        {
          bottom: navbarBottomSpace
        }
      ]}
    >
      <BlurView intensity={80} tint="systemChromeMaterialDark" style={styles.blurBackground} />

      <LinearGradient
        colors={[light(0.05), light(0.02), light(0.05)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.gradientOverlay}
      />

      <LinearGradient
        colors={[light(0.05), "transparent", "transparent", dark(0.08)]}
        locations={[0, 0.1, 0.9, 1]}
        style={styles.innerVignette}
      />

      <LinearGradient
        colors={[dark(0.1), "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.sideShadowLeft}
      />

      <LinearGradient
        colors={["transparent", dark(0.1)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.sideShadowRight}
      />

      <View style={styles.borderOverlay} />

      {/* Button Wrapper */}
      <View style={styles.buttonContainer} accessibilityRole="tablist">
        {orderedRoutes.map((route) => {
          const isFocused = state.routes[state.index].key === route.key;

          const onPress = () => {
            const event = emitter.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true
            });

            if (!isFocused && !event.defaultPrevented) {
              triggerHaptic();
              navigateToTab(route.key);
            }
          };

          return <NavbarItem key={route.key} route={route} isFocused={isFocused} onPress={onPress} />;
        })}
      </View>
    </View>
  );
}

const getStyles = (theme) => {
  const { light } = glassLayers(theme);
  return StyleSheet.create({
    shadowContainer: {
      position: "absolute",
      left: 20,
      right: 20,
      height: 65,
      borderRadius: Radius.full,
      boxShadow: Shadows.floating,
      elevation: 10,
      backgroundColor: "transparent"
    },
    blurBackground: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: Radius.full,
      overflow: "hidden"
    },
    buttonContainer: {
      flex: 1,
      flexDirection: "row",
      justifyContent: "space-around",
      alignItems: "center"
    },
    innerVignette: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: Radius.full
    },
    borderOverlay: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: Radius.full,
      borderWidth: 1,
      borderTopColor: light(0.1),
      borderLeftColor: light(0.075),
      borderRightColor: light(0.075),
      borderBottomColor: light(0.04)
    },
    gradientOverlay: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: Radius.full,
      opacity: 0.5
    },
    sideShadowLeft: {
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      width: 30,
      borderTopLeftRadius: Radius.full,
      borderBottomLeftRadius: Radius.full
    },
    sideShadowRight: {
      position: "absolute",
      top: 0,
      bottom: 0,
      right: 0,
      width: 30,
      borderTopRightRadius: Radius.full,
      borderBottomRightRadius: Radius.full
    }
  });
};
