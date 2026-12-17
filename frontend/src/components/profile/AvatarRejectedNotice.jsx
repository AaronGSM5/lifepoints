import { useTranslation } from "react-i18next";

import { useQueryClient } from "@tanstack/react-query";

import { profileKeys } from "@/api/profile/profileOptions";
import { useAvatarAttempt } from "@/api/profile/useAvatarUpload";
import FormError from "@/components/auth/FormError";
import AppPressable from "@/components/ui/AppPressable";
import { useProfileView } from "@/hooks/useProfileView";

// Hinweis, wenn der worker das Profilbild abgelehnt hat (GET /me → avatarStatus "rejected"), das die Person in dieser
// App-Sitzung hochgeladen hat. Ohne Hinweis zeigt die App still wieder das alte Bild. Nach einem App-Neustart ist er
// weg, auch wenn das Backend weiter "rejected" meldet; ein neuer Upload, der wieder abgelehnt wird, zeigt ihn erneut.
// `hidden` blendet ihn aus, solange im Formular schon ein neues Bild gewählt ist.
// `dismissible`: Tippen blendet den Hinweis bis zum nächsten Upload aus (Profil-Tab).
const AvatarRejectedNotice = ({ hidden = false, dismissible = false }) => {
  const { t } = useTranslation("common");
  const queryClient = useQueryClient();
  const { data } = useProfileView();
  const attempted = useAvatarAttempt();

  if (hidden || !attempted || data?.avatarStatus !== "rejected") return null;

  const notice = <FormError message={t("Your profile picture could not be used. Please choose a different one.")} />;
  if (!dismissible) return notice;

  return (
    <AppPressable
      onPress={() => queryClient.setQueryData(profileKeys.avatarAttempt, false)}
      accessibilityHint={t("close")}
    >
      {notice}
    </AppPressable>
  );
};

export default AvatarRejectedNotice;
