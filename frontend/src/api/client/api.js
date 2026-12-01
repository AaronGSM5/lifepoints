import { account } from "@/api/client/appwrite";

const BACKEND_URL = process.env.API_URL || "http://localhost:6767/api/v1";

// `auth: false` für öffentliche Endpunkte (z. B. /config), die schon vor dem Login gebraucht werden.
export async function apiRequest(endpoint, options = {}) {
  const { auth = true, ...fetchOptions } = options;
  try {
    const authHeader = auth ? { Authorization: `Bearer ${(await account.createJWT()).jwt}` } : {};

    const headers = {
      "Content-Type": "application/json",
      ...authHeader,
      ...fetchOptions.headers
    };

    const response = await fetch(`${BACKEND_URL}${endpoint}`, {
      ...fetchOptions,
      headers
    });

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
