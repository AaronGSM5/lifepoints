import useStore from "@/store/useStore";

import { authCredentials, authHeaders } from "./authClient";
import { API_URL } from "./config";

export async function apiRequest(endpoint, options = {}) {
  try {
    const headers = {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...options.headers
    };

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: authCredentials
    });

    // Session abgelaufen oder ungültig: zurück zum Login
    if (response.status === 401) {
      useStore.getState().logout();
    }

    const responseText = await response.text();

    if (!response.ok) {
      console.error("API Fehler-Antwort:", responseText);
      throw new Error(`API error: ${response.status}`);
    }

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
