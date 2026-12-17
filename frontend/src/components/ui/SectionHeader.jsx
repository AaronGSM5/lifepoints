import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";

import SectionHeaderSkeleton from "./SectionHeaderSkeleton";

const SectionHeader = memo(
  ({
    title,
    icon,
    iconColor,
    iconOutline = false,
    rightLabel,
    rightIcon,
    onRightPress,
    // Pflicht bei rightIcon ohne rightLabel: Beschreibung für Screenreader
    rightAccessibilityLabel,
    style,
    textStyle,
    isLoading
  }) => {
    if (isLoading) return <SectionHeaderSkeleton style={style} icon={icon} rightLabel={rightLabel} styles={styles} />;

    return (
      <View style={[styles.container, style]}>
        <View style={styles.leftGroup}>
          {icon && <Icon name={icon} size={20} color={iconColor} outline={iconOutline} />}
          <AppText type="title" style={textStyle}>
            {title}
          </AppText>
        </View>

        {((rightLabel && onRightPress) || rightIcon) && (
          <AppButton
            variant="link"
            title={rightLabel}
            icon={rightIcon || undefined}
            size="sm"
            onPress={onRightPress}
            accessibilityLabel={rightAccessibilityLabel}
          />
        )}
      </View>
    );
  }
);
SectionHeader.displayName = "SectionHeader";

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md
  },
  leftGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm
  }
});

export default SectionHeader;
