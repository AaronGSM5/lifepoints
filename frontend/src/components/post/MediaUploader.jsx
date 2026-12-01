import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

import { Icon } from "../icons/Icon";
import AppImage from "../ui/AppImage";
import AppText from "../ui/AppText";
import BaseCard from "../ui/BaseCard";

const MediaUploader = memo(({ isPublic, media, setMedia, pickMedia }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("post");

  const hasMedia = media && media.uri;

  return (
    <BaseCard style={[styles.container, !hasMedia && styles.placeholder]} onPress={pickMedia} padding={0}>
      {hasMedia ? (
        <AppImage source={media.uri} variant={"fill"} />
      ) : (
        <View style={styles.placeholderContent}>
          <Icon name="camera" size={32} color={MyTheme.muted} />
          <AppText style={{ color: MyTheme.muted, marginTop: Spacing.sm }}>
            {isPublic ? t("Upload photo (Required)") : t("Upload photo (Optional)")}
          </AppText>
        </View>
      )}

      {hasMedia && (
        <Icon
          name="trash"
          size={16}
          color="#fff"
          onPress={() => setMedia(null)}
          style={styles.removeBtn}
          accessibilityLabel={t("common:Remove media")}
        />
      )}
    </BaseCard>
  );
});
MediaUploader.displayName = "MediaUploader";

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      width: "100%",
      aspectRatio: 4 / 5,
      overflow: "hidden",
      marginBottom: Spacing.lg,
      position: "relative"
    },
    placeholder: {
      backgroundColor: theme.separator,
      justifyContent: "center",
      alignItems: "center",
      borderColor: theme.separator,
      borderStyle: "dashed"
    },
    placeholderContent: {
      alignItems: "center"
    },
    removeBtn: {
      position: "absolute",
      top: Spacing.sm,
      right: Spacing.sm,
      backgroundColor: "rgba(0,0,0,0.7)",
      padding: Spacing.sm,
      borderRadius: Spacing.borderRadius.full
    }
  });

export default MediaUploader;
