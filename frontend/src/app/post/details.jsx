import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, KeyboardAvoidingView, Platform, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useRouter } from "expo-router";

import FormError from "@/components/auth/FormError";
import { Icon } from "@/components/icons/Icon";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import ShareButtons from "@/components/post/ShareButtons";
import AppBadge from "@/components/ui/AppBadge";
import AppIconButton from "@/components/ui/AppIconButton";
import AppText from "@/components/ui/AppText";
import Avatar from "@/components/ui/Avatar";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { Typography } from "@/constants/Typography";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useKeyboardVisible } from "@/hooks/useKeyboardVisible";
import useStore from "@/store/useStore";
import { CAPTION_MAX_LENGTH, getCompletedLabelKey, getRecentlyCompletedTasks } from "@/utils/postHelpers";

const IMAGE_CARD_SHARE = 0.4;
const COMPACT_IMAGE_SIZE = 64;
const SHARE_BAR_HEIGHT = 64;
const SHARE_BAR_OFFSET = 12;

const formatTime = (iso) => {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

// Screen 2 von „Post erstellen“: Beschreibung schreiben und für Freunde oder öffentlich teilen.
// MVP: Der Post wird lokal gespeichert (addPost), bis die App den Posts-Endpoint nutzt.
export default function PostDetailsScreen() {
  const router = useRouter();
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("post");
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const isKeyboardVisible = useKeyboardVisible();

  const postDraft = useStore((state) => state.postDraft);
  const activities = useStore((state) => state.activities);
  const profile = useStore((state) => state.profile);
  const addPost = useStore((state) => state.addPost);
  const setPostDraftCaption = useStore((state) => state.setPostDraftCaption);
  const clearPostDraft = useStore((state) => state.clearPostDraft);

  const [postingVisibility, setPostingVisibility] = useState(null);
  const [error, setError] = useState(null);

  // Gewählter Task muss weiterhin in den letzten 24 h erledigt sein
  const task = useMemo(
    () => getRecentlyCompletedTasks(activities).find((entry) => String(entry.id) === String(postDraft.taskId)) ?? null,
    [activities, postDraft.taskId]
  );
  const isDraftValid = Boolean(postDraft.media?.uri) && task !== null;

  useEffect(() => {
    // Direkt geöffnet (Deep Link, Neustart) oder Task inzwischen zu alt: zurück zur Auswahl
    if (!isDraftValid && postingVisibility === null) router.replace("/post/create");
  }, [isDraftValid, postingVisibility, router]);

  const handleShare = useCallback(
    (visibility) => {
      setError(null);
      setPostingVisibility(visibility);
      try {
        addPost({
          id: `post-${Date.now()}`,
          type: "image",
          username: profile?.username,
          avatar: profile?.avatar || undefined,
          badge: profile?.activeStatusBadge || undefined,
          description: postDraft.caption.trim(),
          image: postDraft.media.uri,
          taskId: task.id,
          taskName: task.title,
          taskPoints: task.points,
          isPublic: visibility === "public",
          initialLikes: 0,
          createdAt: new Date().toISOString()
        });
        clearPostDraft();
        router.dismissAll();
        router.replace("/home");
      } catch (err) {
        console.error("Post erstellen fehlgeschlagen:", err);
        setError(t("Your post could not be shared. Please try again."));
        setPostingVisibility(null);
      }
    },
    [addPost, clearPostDraft, postDraft, profile, router, t, task]
  );

  if (!isDraftValid) return null;

  const chip = (
    <View style={styles.chip}>
      <Icon name={task.icon || "tasks"} size={18} color={MyTheme.accent} />
      <View style={styles.chipText}>
        <AppText bold numberOfLines={1}>
          {task.title}
        </AppText>
        <AppText type="caption" style={styles.muted}>
          {`${t(getCompletedLabelKey(task.completedAt))}, ${formatTime(task.completedAt)}`}
        </AppText>
      </View>
      <AppBadge label={`+${task.points} LP`} variant="glass" style={styles.points} />
    </View>
  );

  return (
    <ScreenWrapper variant="plain" scrollable={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.topBar}>
          <View style={styles.topTitle} pointerEvents="none">
            <AppText bold>{t("New post")}</AppText>
          </View>
          <AppIconButton icon="back" accessibilityLabel={t("Back")} onPress={() => router.back()} />
        </View>

        {!isKeyboardVisible && (
          <View style={[styles.imageCard, { height: height * IMAGE_CARD_SHARE }]}>
            <Image testID="post-image" source={{ uri: postDraft.media.uri }} style={styles.image} resizeMode="cover" />
            <View style={styles.chipOverlay}>{chip}</View>
          </View>
        )}

        <View style={[styles.captionCard, isKeyboardVisible && styles.captionCardCompact]}>
          <View style={styles.author}>
            <Avatar source={profile?.avatar || undefined} name={profile?.name || profile?.username} size="small" />
            <AppText bold>{profile?.username}</AppText>
          </View>
          <View style={styles.captionRow}>
            {isKeyboardVisible && (
              <Image
                testID="post-image-compact"
                source={{ uri: postDraft.media.uri }}
                style={styles.compactImage}
                resizeMode="cover"
              />
            )}
            <TextInput
              value={postDraft.caption}
              onChangeText={setPostDraftCaption}
              placeholder={t("Write a caption...")}
              placeholderTextColor={MyTheme.textMuted}
              multiline
              maxLength={CAPTION_MAX_LENGTH}
              style={[styles.input, { color: MyTheme.text }]}
              accessibilityLabel={t("Caption")}
            />
          </View>
          <AppText type="caption" style={styles.counter}>
            {`${postDraft.caption.length} / ${CAPTION_MAX_LENGTH}`}
          </AppText>
          <FormError message={error} />
        </View>

        <ShareButtons
          onShare={handleShare}
          loadingVisibility={postingVisibility}
          style={[styles.shareBar, { marginBottom: isKeyboardVisible ? Spacing.sm : SHARE_BAR_OFFSET + insets.bottom }]}
        />
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    flex: {
      flex: 1,
      gap: Spacing.md
    },
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: Spacing.sm
    },
    // Titel über die ganze Breite zentriert, unabhängig von der Breite des Zurück-Buttons
    topTitle: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: "center",
      justifyContent: "center"
    },
    imageCard: {
      borderRadius: Radius.lg,
      overflow: "hidden",
      backgroundColor: theme.surface
    },
    image: {
      ...StyleSheet.absoluteFillObject
    },
    chipOverlay: {
      position: "absolute",
      left: Spacing.sm,
      right: Spacing.sm,
      bottom: Spacing.sm
    },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      padding: Spacing.sm,
      borderRadius: Radius.lg,
      backgroundColor: theme.background,
      borderWidth: 1,
      borderColor: theme.border
    },
    chipText: {
      flex: 1
    },
    points: {
      alignSelf: "center"
    },
    muted: {
      color: theme.textMuted
    },
    captionCard: {
      flex: 1,
      minHeight: 120,
      padding: Spacing.md,
      gap: Spacing.sm,
      borderRadius: Radius.lg,
      backgroundColor: theme.glass,
      borderWidth: 1,
      borderColor: theme.borderStrong
    },
    captionCardCompact: {
      minHeight: 0
    },
    author: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    captionRow: {
      flex: 1,
      flexDirection: "row",
      gap: Spacing.sm
    },
    compactImage: {
      width: COMPACT_IMAGE_SIZE,
      height: COMPACT_IMAGE_SIZE,
      borderRadius: Radius.sm
    },
    input: {
      flex: 1,
      ...Typography.body,
      textAlignVertical: "top"
    },
    counter: {
      alignSelf: "flex-end",
      color: theme.textMuted
    },
    shareBar: {
      height: SHARE_BAR_HEIGHT
    }
  });
