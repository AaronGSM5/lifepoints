import React, { forwardRef, memo, useCallback, useMemo, useState } from "react";
import { Platform, StyleSheet, TextInput, View } from "react-native";

import { BlurView } from "expo-blur";

import AppPressable from "@/components/ui/AppPressable";
import AppText from "@/components/ui/AppText";
import { Radius } from "@/constants/Radius";
import { Shadows } from "@/constants/Shadows";
import { Spacing } from "@/constants/Spacing";
import { Typography } from "@/constants/Typography";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { Icon } from "../icons/Icon";

const AppInput = memo(
  forwardRef(
    (
      {
        label,
        icon,
        error,
        isValid,
        style,
        containerStyle,
        inputStyle,
        rightIcon,
        onRightIconPress,
        rightIconLabel,
        rightContent,
        bottomMargin = true,
        blur = false,
        blurIntensity = 65,
        blurTint,
        onFocus,
        onBlur,
        value,
        maxLength,
        showCharCount = false,
        ...props
      },
      ref
    ) => {
      const MyTheme = useAppTheme();
      const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
      const [isFocused, setIsFocused] = useState(false);

      const isMultiline = props.multiline;
      const currentLength = value?.length || 0;

      const handleFocus = useCallback(
        (e) => {
          setIsFocused(true);
          if (onFocus) onFocus(e);
        },
        [onFocus]
      );

      const handleBlur = useCallback(
        (e) => {
          setIsFocused(false);
          if (onBlur) onBlur(e);
        },
        [onBlur]
      );

      const inputContent = (
        <>
          {icon && (
            <Icon
              name={icon}
              size={20}
              color={isFocused ? MyTheme.accent : MyTheme.textMuted}
              style={styles.leftIcon}
            />
          )}

          <TextInput
            ref={ref}
            style={[styles.input, isMultiline && styles.inputMultiline, style]}
            placeholderTextColor={MyTheme.textMuted}
            selectionColor={MyTheme.accent}
            underlineColorAndroid="transparent"
            cursorColor={MyTheme.accent}
            textAlignVertical={isMultiline ? "top" : "center"}
            accessibilityLabel={label || props.placeholder}
            accessibilityHint={typeof error === "string" ? error : undefined}
            accessibilityState={{ disabled: props.editable === false }}
            value={value}
            maxLength={maxLength}
            {...props}
            onFocus={handleFocus}
            onBlur={handleBlur}
          />

          {rightContent ? (
            rightContent
          ) : rightIcon ? (
            <AppPressable
              onPress={onRightIconPress}
              style={styles.rightIcon}
              accessibilityRole="button"
              accessibilityLabel={rightIconLabel}
              hitSlop={12}
            >
              <Icon name={rightIcon} size={20} />
            </AppPressable>
          ) : null}
        </>
      );

      const containerStyles = [
        styles.container,
        isFocused && { borderColor: MyTheme.accent, backgroundColor: addOpacity(MyTheme.accent, 0.05) },
        error && styles.containerError,
        isValid && !isFocused && { borderColor: MyTheme.accent },
        isMultiline && styles.containerMultiline,
        blur && { backgroundColor: "transparent" },
        inputStyle
      ];

      const hasFooter = typeof error === "string" || (showCharCount && maxLength);

      return (
        <View style={[styles.wrapper, containerStyle, { marginBottom: bottomMargin ? Spacing.lg : 0 }]}>
          {label && (
            <AppText
              type="bodySmall"
              style={styles.label}
              bold
              importantForAccessibility="no"
              accessibilityElementsHidden
            >
              {label}
            </AppText>
          )}

          {blur ? (
            <BlurView
              intensity={Platform.OS === "android" ? 100 : blurIntensity}
              tint={blurTint || "dark"}
              experimentalBlurMethod="dimezisBlurView"
              style={[{ overflow: "hidden" }, ...containerStyles]}
            >
              {inputContent}
            </BlurView>
          ) : (
            <View style={containerStyles}>{inputContent}</View>
          )}

          {hasFooter && (
            <View style={styles.footerContainer}>
              {typeof error === "string" ? (
                <AppText
                  type="small"
                  style={styles.errorText}
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                >
                  {error}
                </AppText>
              ) : (
                <View />
              )}

              {showCharCount && maxLength && (
                <AppText
                  type="small"
                  bold={currentLength >= maxLength}
                  style={[styles.charCount, currentLength >= maxLength && styles.charCountWarning]}
                >
                  {currentLength} / {maxLength}
                </AppText>
              )}
            </View>
          )}
        </View>
      );
    }
  )
);

AppInput.displayName = "AppInput";

const getStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      width: "100%"
    },
    label: {
      marginBottom: Spacing.xs,
      marginLeft: Spacing.xs
    },
    container: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.glass,
      borderRadius: Radius.lg,
      borderWidth: 1,
      borderColor: theme.borderStrong,
      minHeight: 54,
      paddingHorizontal: Spacing.md,
      boxShadow: Shadows.card
    },
    containerMultiline: {
      height: "auto",
      minHeight: 100,
      alignItems: "flex-start",
      paddingVertical: Spacing.xs
    },
    containerError: {
      borderColor: theme.error,
      backgroundColor: addOpacity(theme.error, 0.05)
    },
    input: {
      flex: 1,
      // ohne Zeilenhöhe: die verschiebt in einzeiligen TextInputs auf iOS den Text vertikal
      fontSize: Typography.body.fontSize,
      fontFamily: Typography.body.fontFamily,
      color: theme.text,
      height: "100%",
      ...Platform.select({ web: { outlineStyle: "none" } })
    },
    inputMultiline: {
      height: "auto",
      minHeight: 80,
      paddingTop: Spacing.sm,
      paddingBottom: Spacing.sm
    },
    leftIcon: {
      marginRight: Spacing.sm
    },
    rightIcon: {
      width: 40,
      height: 40,
      borderRadius: Radius.full,
      alignItems: "center",
      justifyContent: "center",
      marginRight: -Spacing.sm
    },
    errorText: {
      color: theme.error,
      marginTop: Spacing.xs,
      marginLeft: Spacing.xs
    },
    footerContainer: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginTop: Spacing.xs,
      paddingHorizontal: Spacing.xs
    },
    charCount: {
      color: theme.textMuted,
      marginLeft: Spacing.sm
    },
    charCountWarning: {
      color: theme.error
    }
  });

export default AppInput;
