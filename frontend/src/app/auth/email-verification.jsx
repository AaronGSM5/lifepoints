import React, { forwardRef, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { TouchableOpacity } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { router, useLocalSearchParams } from "expo-router";

import { appLink, authClient, authErrorKey } from "@/api/client/authClient";
import FormError from "@/components/auth/FormError";
import { Icon } from "@/components/icons/Icon";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

// Animated setzt immer collapsable={false}; react-native-svg schreibt das im Web als Attribut in <circle>
// und React warnt ("non-boolean attribute collapsable"). Für SVG-Elemente ist es bedeutungslos, also verwerfen.
const CircleWithoutCollapsable = forwardRef(({ collapsable: _collapsable, ...props }, ref) => <Circle ref={ref} {...props} />);
CircleWithoutCollapsable.displayName = "CircleWithoutCollapsable";

const AnimatedCircle = Animated.createAnimatedComponent(CircleWithoutCollapsable);

// Nach der Registrierung bzw. bei Login mit unbestätigter E-Mail (E-Mail kommt als Parameter)
const EmailVerification = () => {
  const { email } = useLocalSearchParams();
  const theme = useAppTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const { t } = useTranslation("auth");
  const [isSending, setIsSending] = useState(false);
  // Rückmeldung zum erneuten Senden inline statt per Alert (Alert.alert zeigt im Web nichts an)
  const [resendError, setResendError] = useState(null);
  const [isResent, setIsResent] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [progressAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (timeLeft <= 0) {
      progressAnim.setValue(1);
      return;
    }
    const nextProgress = (30 - (timeLeft - 1)) / 30;

    Animated.timing(progressAnim, {
      toValue: nextProgress,
      duration: 1000,
      easing: Easing.linear,
      useNativeDriver: false
    }).start();
  }, [timeLeft, progressAnim]);

  useEffect(() => {
    if (timeLeft <= 0) return;

    const intervalId = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(intervalId);
  }, [timeLeft]);

  const handleResend = async () => {
    setResendError(null);
    setIsResent(false);
    try {
      setIsSending(true);
      if (!email) throw new Error("Keine E-Mail-Adresse");
      const { error } = await authClient.sendVerificationEmail({ email, callbackURL: appLink("/auth/login") });
      // Erwartbare Fehler (z. B. Rate Limit) mit passender Meldung
      if (error) {
        setResendError(t(authErrorKey(error)));
        return;
      }

      progressAnim.setValue(0);
      setTimeLeft(30);
      setIsResent(true);
    } catch (error) {
      console.error("Bestätigungsmail konnte nicht gesendet werden:", error);
      setResendError(t("Something went wrong. Please try again."));
    } finally {
      setIsSending(false);
    }
  };

  const size = 90;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;

  const strokeDashoffset = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0]
  });

  const isResendDisabled = isSending || timeLeft > 0;

  return (
    <ScreenWrapper variant="stack">
      <View style={styles.container}>
        <View style={{ flex: 1, justifyContent: "space-between" }}>
          <View>
            <View style={[styles.iconContainer, { backgroundColor: addOpacity(theme.primaryAccent, 0.1) }]}>
              <Icon name="mail" size={48} color={theme.primaryAccentText} />
            </View>

            <View style={styles.textContainer}>
              <AppText bold type="heading" style={styles.title}>
                {t("Verify your email")}
              </AppText>
              <AppText type="body" style={styles.subtitle}>
                {t(
                  "We've sent you a verification link. Please check your inbox and click the link to fully activate your account."
                )}
                {email ? `\n${email}` : ""}
              </AppText>
            </View>
          </View>
          <View style={styles.timerWrapper}>
            <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
              <Circle
                stroke={addOpacity(theme.muted, 0.2)}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                strokeWidth={strokeWidth}
                fill="none"
              />
              <AnimatedCircle
                stroke={theme.primaryAccent}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </Svg>

            <View style={styles.timerTextContainer}>
              <AppText bold style={[styles.timerText, { color: timeLeft > 0 ? theme.text : theme.primaryAccentText }]}>
                {timeLeft > 0 ? timeLeft : "0"}
              </AppText>
              <AppText style={styles.timerLabel}>{t("sec")}</AppText>
            </View>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <FormError message={resendError} />
          {isResent && (
            <AppText style={[styles.resentText, { color: theme.primaryAccentText }]} accessibilityLiveRegion="polite">
              {t("We've sent you a new verification email.")}
            </AppText>
          )}
          <AppButton
            title={t("Resend email")}
            disabled={isResendDisabled}
            loading={isSending}
            onPress={handleResend}
          />

          <AppButton
            title={t("Confirmed – go to login")}
            variant="outline"
            onPress={() => router.replace("/auth/login")}
          />

          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.secondaryButton}
            onPress={() => router.replace("/auth/register")}
            accessibilityRole="button"
          >
            <AppText style={[styles.secondaryButtonText, { color: theme.muted }]}>
              {t("Use a different email address")}
            </AppText>
          </TouchableOpacity>
        </View>
      </View>
    </ScreenWrapper>
  );
};

EmailVerification.displayName = "EmailVerification";

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: "space-between"
    },
    iconContainer: {
      width: 96,
      height: 96,
      borderRadius: Spacing.borderRadius.full,
      justifyContent: "center",
      alignItems: "center",
      alignSelf: "center",
      marginBottom: Spacing.lg
    },
    textContainer: {
      alignItems: "center",
      marginBottom: Spacing.xl
    },
    title: {
      fontSize: 22,
      textAlign: "center",
      marginBottom: Spacing.sm,
      color: theme.text
    },
    subtitle: {
      textAlign: "center",
      color: theme.muted,
      lineHeight: 20,
      paddingHorizontal: Spacing.md
    },
    timerWrapper: {
      width: 120,
      height: 120,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: Spacing.xl,
      alignSelf: "center"
    },
    timerTextContainer: {
      position: "absolute",
      justifyContent: "center",
      alignItems: "center"
    },
    timerText: {
      fontSize: 32,
      lineHeight: 36
    },
    timerLabel: {
      fontSize: 14,
      color: theme.muted,
      marginTop: -4
    },
    buttonContainer: {
      width: "100%",
      gap: Spacing.md,
      marginBottom: Spacing.md
    },
    resentText: {
      fontSize: 12,
      textAlign: "center"
    },
    primaryButton: {
      height: 50,
      borderRadius: Spacing.borderRadius.md,
      justifyContent: "center",
      alignItems: "center"
    },
    primaryButtonText: {
      color: "#FFFFFF",
      fontSize: 16
    },
    secondaryButton: {
      height: 44,
      justifyContent: "center",
      alignItems: "center"
    },
    secondaryButtonText: {
      fontSize: 15
    }
  });

export default EmailVerification;
