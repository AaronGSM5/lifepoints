import { memo } from "react";

import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

// Formular-Fehler, der zu keinem einzelnen Feld gehört (gleiche Optik wie der Fehlertext von AppInput).
// Ersetzt Alert.alert, das im Web nichts anzeigt.
const FormError = memo(({ message }) => {
  const MyTheme = useAppTheme();
  if (!message) return null;

  return (
    <AppText
      type="small"
      style={{ color: MyTheme.error, marginHorizontal: Spacing.xs }}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      {message}
    </AppText>
  );
});

FormError.displayName = "FormError";

export default FormError;
