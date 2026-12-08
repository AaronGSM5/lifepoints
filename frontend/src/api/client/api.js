import useStore from "@/store/useStore";
import { DEBUG_FORCE_LOADING } from "@/utils/debugForceLoading";

import { authCredentials, authHeaders } from "./authClient";
import { API_URL } from "./config";
import { clearLocalSession } from "./session";

// Fehler mit HTTP-Status und Fehlercode des Backends (z. B. "username_taken", "task_already_active")
const createApiError = (status, responseText) => {
  let code;
  try {
    code = JSON.parse(responseText)?.error;
  } catch {
    code = undefined;
  }
  const error = new Error(`API error: ${status}${code ? ` (${code})` : ""}`);
  error.status = status;
  error.code = code;
  return error;
};

export async function apiRequest(endpoint, options = {}) {
  // TEMPORÄR: Anfragen bleiben offen, alle Queries im Ladezustand
  if (DEBUG_FORCE_LOADING) return new Promise(() => {});

  try {
    const headers = {
      "Content-Type": "application/json",
      ...(await authHeaders()),
      ...options.headers
    };

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: authCredentials
    });

    // Session abgelaufen oder ungültig: zurück zum Login.
    // Nur einmal aufräumen, auch wenn mehrere parallele Requests gleichzeitig 401 bekommen.
    if (response.status === 401 && useStore.getState().isAuthenticated) {
      clearLocalSession();
    }

    const responseText = await response.text();

    if (!response.ok) {
      console.error("API Fehler-Antwort:", responseText);
      throw createApiError(response.status, responseText);
    }

    // 204 No Content
    if (!responseText) return null;

    try {
      return JSON.parse(responseText);
    } catch {
      console.error("Konnte Antwort nicht als JSON parsen. Raw Data:", responseText);
      throw new Error("Server hat keine gültige JSON-Antwort gesendet.");
    }
  } catch (error) {
    console.error("Backend API request failed:", error);
    throw error;
  }
}
