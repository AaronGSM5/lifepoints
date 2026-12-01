import { account } from "@/api/client/appwrite";

const BACKEND_URL = process.env.API_URL || "http://localhost:6767/api/v1";
// Basis ohne Versionspfad, z. B. für GET /api/config.
const BACKEND_ROOT_URL = BACKEND_URL.replace(/\/v\d+\/?$/, "");

/**
 * @param {string} endpoint
 * @param {RequestInit & { auth?: boolean, versioned?: boolean }} options
 *   auth: false → ohne Appwrite-JWT (für öffentliche Endpunkte vor dem Login)
 *   versioned: false → relativ zu /api statt /api/v1
 */
export async function apiRequest(endpoint, options = {}) {
  const { auth = true, versioned = true, ...fetchOptions } = options;

  try {
    const headers = {
      "Content-Type": "application/json",
      ...fetchOptions.headers
    };

    if (auth) {
      const { jwt } = await account.createJWT();
      headers.Authorization = `Bearer ${jwt}`;
    }

    const baseUrl = versioned ? BACKEND_URL : BACKEND_ROOT_URL;
    const response = await fetch(`${baseUrl}${endpoint}`, {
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
