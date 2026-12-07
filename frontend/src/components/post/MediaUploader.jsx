import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { Radius } from "@/constants/Radius";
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
    <View style={styles.wrapper}>
      <BaseCard style={[styles.container, !hasMedia && styles.placeholder]} onPress={pickMedia} padding={0}>
        {hasMedia ? (
          <AppImage source={media.uri} variant={"fill"} />
        ) : (
          <View style={styles.placeholderContent}>
            <Icon name="camera" size={32} color={MyTheme.textMuted} />
            <AppText style={{ color: MyTheme.textMuted, marginTop: Spacing.sm }}>
              {isPublic ? t("Upload photo (Required)") : t("Upload photo (Optional)")}
            </AppText>
          </View>
        )}
      </BaseCard>

      {/* Geschwister statt Kind der Karte: verschachtelte Pressables ergeben im Web <button> in <button> */}
      {hasMedia && (
        <Icon
          name="trash"
          size={16}
          color={MyTheme.text}
          onPress={() => setMedia(null)}
          style={styles.removeBtn}
          accessibilityLabel={t("common:Remove media")}
        />
      )}
    </View>
  );
});
MediaUploader.displayName = "MediaUploader";

const getStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      width: "100%",
      position: "relative",
      marginBottom: Spacing.lg
    },
    container: {
      width: "100%",
      aspectRatio: 4 / 5,
      overflow: "hidden"
    },
    placeholder: {
      backgroundColor: theme.border,
      justifyContent: "center",
      alignItems: "center",
      borderColor: theme.border,
      borderStyle: "dashed"
    },
    placeholderContent: {
      alignItems: "center"
    },
    removeBtn: {
      position: "absolute",
      top: Spacing.sm,
      right: Spacing.sm,
      backgroundColor: theme.overlay,
      padding: Spacing.sm,
      borderRadius: Radius.full
    }
  });

export default MediaUploader;
