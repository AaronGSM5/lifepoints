import { Platform } from "react-native";

import { expoClient } from "@better-auth/expo/client";
import { usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import * as Linking from "expo-linking";
import * as SecureStore from "expo-secure-store";

import { AUTH_BASE_URL } from "./config";

import "react-native-url-polyfill/auto";

// Anmeldung über better-auth im eigenen Backend (kein externer Anbieter).
// Auf iOS/Android liegt das Session-Cookie verschlüsselt im SecureStore, im Browser als normales Cookie.
export const authClient = createAuthClient({
  baseURL: AUTH_BASE_URL,
  plugins: [
    expoClient({
      scheme: "lifepoints",
      storagePrefix: "lifepoints",
      storage: SecureStore
    }),
    usernameClient()
  ]
});

// Deep-Link in die App (Expo Go: exp://…/--/pfad, Build: lifepoints://pfad, Web: http://…/pfad).
// Wird als Ziel für Links in Bestätigungs- und Passwort-Mails verwendet.
export const appLink = (path) => Linking.createURL(path);

// Header für eigene API-Aufrufe: native Apps schicken das gespeicherte Session-Cookie selbst mit.
// authClient.getCookie() ist asynchron (liest aus dem SecureStore), deshalb muss darauf gewartet werden.
export const authHeaders = async () => {
  if (Platform.OS === "web") return {};
  const cookie = await authClient.getCookie();
  return cookie ? { Cookie: cookie } : {};
};

// Native: Cookie kommt aus authHeaders(), nicht aus dem Cookie-Speicher des Systems
export const authCredentials = Platform.OS === "web" ? "include" : "omit";

// Fehlercodes von better-auth in Übersetzungsschlüssel (Namespace auth) übersetzen
export const authErrorKey = (error) => {
  switch (error?.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "Invalid email or password.";
    case "INVALID_EMAIL":
      return "Please enter a valid email address.";
    case "EMAIL_NOT_VERIFIED":
      return "Please confirm your email address first.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists.";
    case "USERNAME_IS_ALREADY_TAKEN":
    case "USERNAME_IS_ALREADY_TAKEN_PLEASE_TRY_ANOTHER":
      return "Username is already taken.";
    case "INVALID_USERNAME":
    case "USERNAME_TOO_SHORT":
    case "USERNAME_TOO_LONG":
      return "Invalid username.";
    case "INVALID_PASSWORD":
      return "Wrong password.";
    case "PASSWORD_TOO_SHORT":
      return "min. length of 8 characters";
    case "INVALID_TOKEN":
      return "The link is invalid or has expired.";
    case "PASSWORD_REUSED":
      return "Your new password must be different from your old one.";
    default:
      // Rate Limit von better-auth: 429 ohne Fehlercode
      if (error?.status === 429) return "Too many attempts. Please wait a moment and try again.";
      return "Something went wrong. Please try again.";
  }
};
