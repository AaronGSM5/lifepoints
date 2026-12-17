import { useTranslation } from "react-i18next";

import FormError from "@/components/auth/FormError";
import { useProfileView } from "@/hooks/useProfileView";

// Hinweis, wenn der worker das zuletzt gespeicherte Profilbild abgelehnt hat (GET /me → avatarStatus "rejected").
// Ohne Hinweis zeigt die App still wieder das alte Bild. Er verschwindet, sobald ein neues Bild hochgeladen ist;
// `hidden` blendet ihn aus, solange im Formular schon ein neues Bild gewählt ist.
const AvatarRejectedNotice = ({ hidden = false }) => {
  const { t } = useTranslation("common");
  const { data } = useProfileView();

  if (hidden || data?.avatarStatus !== "rejected") return null;

  return <FormError message={t("Your profile picture could not be used. Please choose a different one.")} />;
};

export default AvatarRejectedNotice;
