import { useState } from "react";
import { useTranslation } from "react-i18next";

import FormError from "@/components/auth/FormError";
import AppPressable from "@/components/ui/AppPressable";
import { useProfileView } from "@/hooks/useProfileView";

// Hinweis, wenn der worker das zuletzt gespeicherte Profilbild abgelehnt hat (GET /me → avatarStatus "rejected").
// Ohne Hinweis zeigt die App still wieder das alte Bild. Er verschwindet, sobald ein neues Bild hochgeladen ist;
// `hidden` blendet ihn aus, solange im Formular schon ein neues Bild gewählt ist.
// `dismissible`: Tippen blendet den Hinweis aus (nur im Speicher der Komponente, nach einem App-Neustart ist er
// wieder da). Der Profil-Tab setzt das, damit der Hinweis dort nicht dauerhaft stehen bleibt.
const AvatarRejectedNotice = ({ hidden = false, dismissible = false }) => {
  const { t } = useTranslation("common");
  const { data } = useProfileView();
  const [dismissed, setDismissed] = useState(false);
  const isRejected = data?.avatarStatus === "rejected";

  // Weggetippt gilt nur für die aktuelle Ablehnung: Der Profil-Tab bleibt gemountet, ein neuer Upload (Status
  // processing) muss den Hinweis bei einer erneuten Ablehnung wieder zeigen
  if (dismissed && !isRejected) setDismissed(false);

  if (hidden || dismissed || !isRejected) return null;

  const notice = <FormError message={t("Your profile picture could not be used. Please choose a different one.")} />;
  if (!dismissible) return notice;

  return (
    <AppPressable onPress={() => setDismissed(true)} accessibilityHint={t("close")}>
      {notice}
    </AppPressable>
  );
};

export default AvatarRejectedNotice;
