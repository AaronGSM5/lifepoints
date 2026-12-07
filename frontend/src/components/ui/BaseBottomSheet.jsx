import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Animated,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View
} from "react-native";

import AppText from "@/components/ui/AppText";
import { Duration, Spring } from "@/constants/Motion";
import { Radius } from "@/constants/Radius";
import { Shadows } from "@/constants/Shadows";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { triggerHaptic } from "@/utils/haptics";

import CloseButton from "./CloseButton";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const BaseBottomSheet = memo(
  ({ isVisible, onClose, onAnimationComplete, title, showCloseButton = false, children, containerStyle }) => {
    const MyTheme = useAppTheme();
    const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
    const { t } = useTranslation("common");
    const [showModal, setShowModal] = useState(isVisible);
    const reduceMotion = useReducedMotion();
    // Als Ref, damit ein Wechsel der Einstellung das Öffnen/Schließen nicht erneut auslöst
    const reduceMotionRef = useRef(reduceMotion);
    reduceMotionRef.current = reduceMotion;

    const [slideAnim] = useState(() => new Animated.Value(Dimensions.get("window").height));
    const [fadeAnim] = useState(() => new Animated.Value(0));

    const handleClose = useCallback(() => {
      Keyboard.dismiss();
      onClose();
    }, [onClose]);

    // Zieht das Sheet nach einem abgebrochenen Wisch zurück nach oben
    const snapBack = useCallback(() => {
      if (reduceMotion) {
        slideAnim.setValue(0);
        return;
      }
      Animated.spring(slideAnim, { toValue: 0, ...Spring.sheet, useNativeDriver: Platform.OS !== "web" }).start();
    }, [slideAnim, reduceMotion]);

    const panResponder = useMemo(
      () =>
        PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: (_, gestureState) => {
            return gestureState.dy > 5 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
          },
          onPanResponderMove: (_, gestureState) => {
            if (gestureState.dy > 0) {
              slideAnim.setValue(gestureState.dy);
            }
          },
          onPanResponderTerminationRequest: () => false,
          onShouldBlockNativeResponder: () => true,
          onPanResponderTerminate: () => {
            snapBack();
          },
          onPanResponderRelease: (_, gestureState) => {
            if (gestureState.dy > 150 || gestureState.vy > 1.5) {
              Keyboard.dismiss();
              onClose();
            } else {
              snapBack();
            }
          }
        }),
      [onClose, slideAnim, snapBack]
    );

    useEffect(() => {
      const currentScreenHeight = Dimensions.get("window").height;

      if (isVisible) {
        triggerHaptic();

        setShowModal(true);
        // Mit "Bewegung reduzieren" erscheint und verschwindet das Sheet ohne Gleiten
        if (reduceMotionRef.current) {
          fadeAnim.setValue(1);
          slideAnim.setValue(0);
          return;
        }
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: Duration.normal,
            useNativeDriver: Platform.OS !== "web"
          }),
          Animated.spring(slideAnim, {
            toValue: 0,
            ...Spring.sheet,
            useNativeDriver: Platform.OS !== "web"
          })
        ]).start();
      } else {
        const finish = () => {
          setShowModal(false);
          if (onAnimationComplete) {
            onAnimationComplete();
          }
        };
        if (reduceMotionRef.current) {
          fadeAnim.setValue(0);
          slideAnim.setValue(currentScreenHeight);
          finish();
          return;
        }
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: Duration.medium,
            useNativeDriver: Platform.OS !== "web"
          }),
          Animated.timing(slideAnim, {
            toValue: currentScreenHeight,
            duration: Duration.medium,
            useNativeDriver: Platform.OS !== "web"
          })
        ]).start(finish);
      }
    }, [isVisible, fadeAnim, slideAnim, onAnimationComplete]);

    return (
      <Modal
        visible={showModal}
        transparent={true}
        animationType="none"
        onRequestClose={showCloseButton ? undefined : handleClose}
      >
        <KeyboardAvoidingView
          behavior="padding"
          style={styles.overlay}
          keyboardVerticalOffset={Platform.OS === "android" ? 24 : 0}
        >
          <AnimatedPressable
            onPress={showCloseButton ? undefined : handleClose}
            style={[styles.backdrop, { opacity: fadeAnim }]}
            accessible={!showCloseButton}
            accessibilityRole="button"
            accessibilityLabel={t("close")}
          />

          <Animated.View
            style={[styles.sheetContainer, containerStyle, { transform: [{ translateY: slideAnim }] }]}
            accessibilityViewIsModal
            onAccessibilityEscape={handleClose}
          >
            <View {...(!showCloseButton ? panResponder.panHandlers : {})} style={styles.panResponderArea}>
              {!showCloseButton && (
                <View style={styles.dragHandleContainer}>
                  <View style={styles.dragHandle} />
                </View>
              )}

              {(title || showCloseButton) && (
                <View style={[styles.header, showCloseButton && styles.headerWithoutHandle]}>
                  {title ? <AppText type="h2">{title}</AppText> : <View />}
                  {showCloseButton && <CloseButton withBackground onPress={handleClose} />}
                </View>
              )}
            </View>
            {children}
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    );
  }
);

BaseBottomSheet.displayName = "BaseBottomSheet";

const getStyles = (theme) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: "flex-end"
    },
    backdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: theme.scrimSheet
    },
    sheetContainer: {
      backgroundColor: theme.background,
      borderTopLeftRadius: Radius.lg,
      borderTopRightRadius: Radius.lg,
      overflow: "hidden",
      maxHeight: "80%",
      width: "100%",
      paddingBottom: Platform.OS === "ios" ? 20 : 0,
      boxShadow: Shadows.sheet
    },
    panResponderArea: {
      backgroundColor: theme.background,
      borderTopLeftRadius: Radius.lg,
      borderTopRightRadius: Radius.lg
    },
    dragHandleContainer: {
      alignItems: "center",
      paddingVertical: Spacing.sm
    },
    dragHandle: {
      width: 40,
      height: 4,
      borderRadius: Radius.full,
      backgroundColor: theme.textMuted,
      opacity: 0.5
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      minHeight: 36,
      paddingHorizontal: Spacing.lg,
      marginBottom: Spacing.sm
    },
    headerWithoutHandle: {
      paddingTop: Spacing.md
    }
  });

export default BaseBottomSheet;
