import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import FormError from "@/components/auth/FormError";
import CloseButton from "@/components/ui/CloseButton";
import { Spacing } from "@/constants/Spacing";
import useStore from "@/store/useStore";

// Hinweis, wenn ein Task nicht gestartet werden konnte (POST /runs fehlgeschlagen). Der Task verschwindet dann
// wieder aus Today; ohne Hinweis sähe das aus, als wäre das Tracken verloren gegangen.
const TrackErrorNotice = () => {
  const { t } = useTranslation("tasks");
  const trackError = useStore((state) => state.trackError);
  const setTrackError = useStore((state) => state.setTrackError);

  if (!trackError) return null;

  return (
    <View style={styles.row} testID="track-error-notice">
      <View style={styles.message}>
        <FormError message={t('"{{title}}" could not be started. Please try again.', { title: trackError.title })} />
      </View>
      <CloseButton onPress={() => setTrackError(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm
  },
  message: {
    flex: 1
  }
});

export default TrackErrorNotice;
