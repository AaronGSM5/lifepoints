import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";

import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";

import { useCreatePost } from "@/api/posts/usePosts";
import { useJournal } from "@/api/runs/useRuns";
import FormError from "@/components/auth/FormError";
import ScreenFooter from "@/components/layout/ScreenFooter";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import MediaUploader from "@/components/post/MediaUploader";
import TaskSelector from "@/components/post/TaskSelector";
import AppButton from "@/components/ui/AppButton";
import AppInput from "@/components/ui/AppInput";
import AppText from "@/components/ui/AppText";
import BaseCard from "@/components/ui/BaseCard";
import ScreenTitle from "@/components/ui/ScreenTitle";
import SectionHeader from "@/components/ui/SectionHeader";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

// Höchstlänge der Beschreibung wie im Backend (CreatePostBody.caption, backend/src/contracts/posts.ts)
const CAPTION_MAX_LENGTH = 500;

// Fehlercodes von POST /media/uploads, dem Direkt-Upload (uploadImage) und POST /posts → Text
const POST_ERRORS = {
  run_too_old: "This task was completed more than 24 hours ago. Choose a more recent one.",
  run_already_posted: "You have already posted this task.",
  run_not_found: "This task cannot be posted. Choose another one.",
  run_not_done: "This task cannot be posted. Choose another one.",
  unsupported_image_type: "This image format is not supported. Please use JPG, PNG or WebP.",
  image_too_large: "The image is too large (max. 10 MB).",
  upload_failed: "The image could not be uploaded. Please try again.",
  media_not_uploaded: "The image could not be uploaded. Please try again.",
  media_not_found: "The image could not be uploaded. Please try again.",
  media_already_used: "The image could not be uploaded. Please try again."
};

export default function CreatePost() {
  const router = useRouter();
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("post");
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [caption, setCaption] = useState("");
  const [media, setMedia] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const { mutate: createPost, isPending: isPosting } = useCreatePost();
  // Erledigte Durchläufe aus GET /runs?status=done (neueste zuerst)
  const { entries: doneRuns } = useJournal();

  // Tasks, die in den letzten 24 Stunden erledigt wurden; je Task der neueste Durchlauf (runId für POST /posts)
  const availableTasks = useMemo(() => {
    const oneDayInMs = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const seen = new Set();

    return doneRuns
      .filter((entry) => {
        const timeDifference = now - new Date(entry.time).getTime();
        return timeDifference >= 0 && timeDifference <= oneDayInMs;
      })
      .filter((entry) => {
        const key = String(entry.taskId);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((entry) => ({
        id: entry.taskId,
        runId: entry.runId,
        title: entry.title,
        icon: typeof entry.icon === "string" ? entry.icon : undefined,
        points: entry.points
      }));
  }, [doneRuns]);

  // Jeder Post ist öffentlich und braucht Bild, Beschreibung und einen in den letzten 24 h erledigten Task
  const isPostButtonEnabled = media !== null && caption.trim().length > 0 && selectedTaskId !== null;

  const pickMedia = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      setErrorMessage(t("We need access to your gallery so you can post pictures!"));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      // Nicht entfernen: Mit dem Zuschneiden liefern iOS und Android HEIC-Fotos als JPEG. Ohne kämen iPhone-Fotos
      // oft als HEIC, das das Backend ablehnt (nur JPG/PNG/WebP). Im Web gibt es kein Zuschneiden, dort bleibt
      // HEIC abgelehnt (unsupported_image_type).
      allowsEditing: true,
      quality: 0.8
    });

    if (!result.canceled) {
      const asset = result.assets[0];
      setErrorMessage(null);
      // mimeType und fileSize braucht der Upload (Content-Type, Größenlimit)
      setMedia({
        uri: asset.uri,
        type: "image",
        mimeType: asset.mimeType,
        fileSize: asset.fileSize
      });
    }
  }, [t]);

  // Bild hochladen und POST /posts mit dem gewählten Durchlauf; der Post erscheint danach oben im Feed
  const handlePost = useCallback(() => {
    const task = availableTasks.find((entry) => String(entry.id) === String(selectedTaskId));
    if (!task || !media || isPosting) return;

    setErrorMessage(null);
    createPost(
      { image: media, taskRunId: task.runId, caption },
      {
        onSuccess: () => router.back(),
        onError: (error) => {
          console.error("Post konnte nicht erstellt werden:", error?.code || error?.message);
          setErrorMessage(t(POST_ERRORS[error?.code] || "Your post could not be published. Please try again."));
        }
      }
    );
  }, [availableTasks, caption, createPost, isPosting, media, router, selectedTaskId, t]);

  return (
    <ScreenWrapper variant="stack" scrollable={false}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScreenTitle title={t("Create Post")} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <SectionHeader title={t("Select task")} />
            {availableTasks.length !== 0 ? (
              <TaskSelector tasks={availableTasks} selectedTaskId={selectedTaskId} onSelectTask={setSelectedTaskId} />
            ) : (
              <BaseCard style={styles.emptyTasksCard}>
                <AppText type="title">{t("No available tasks")}</AppText>
                <AppButton title={t("Do a task")} variant="outline" onPress={() => router.push("/tasks")} />
              </BaseCard>
            )}
          </View>

          <View>
            <SectionHeader title={t("Description")} />
            <AppInput
              placeholder={t("What did you achieve today?")}
              multiline
              bottomMargin={false}
              value={caption}
              onChangeText={setCaption}
              maxLength={CAPTION_MAX_LENGTH}
              showCharCount
            />
          </View>

          <View>
            <SectionHeader title={t("Upload photo")} />
            <MediaUploader media={media} setMedia={setMedia} pickMedia={pickMedia} />
          </View>
        </ScrollView>

        <ScreenFooter breakOut style={styles.footer}>
          <FormError message={errorMessage} />
          <AppButton
            title={t("Post")}
            size="lg"
            onPress={handlePost}
            loading={isPosting}
            disabled={!isPostButtonEnabled}
          />
        </ScreenFooter>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const getStyles = () =>
  StyleSheet.create({
    container: {
      flex: 1
    },
    scrollContent: {
      paddingBottom: Spacing.md,
      gap: Spacing.lg
    },
    emptyTasksCard: {
      alignItems: "center",
      gap: Spacing.md
    },
    footer: {
      gap: Spacing.sm
    }
  });
