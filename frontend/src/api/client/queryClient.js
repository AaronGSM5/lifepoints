import { QueryClient } from "@tanstack/react-query";

const MAX_QUERY_RETRIES = 3;

// Wiederholung fehlgeschlagener Queries: Bei 4xx ändert sich die Antwort nicht (401 Session weg, 403/404,
// fehlerhafte Anfrage, 429 Rate-Limit), also sofort den Fehler zeigen. Netzwerkfehler (kein status) und
// 5xx können vorübergehend sein und werden wie im TanStack-Standard bis zu dreimal wiederholt.
export const shouldRetryQuery = (failureCount, error) => {
  const status = error?.status;
  if (status >= 400 && status < 500) return false;
  return failureCount < MAX_QUERY_RETRIES;
};

// Ein QueryClient für die ganze App. Liegt in einem eigenen Modul, damit auch Code außerhalb von React
// (z. B. der Logout bei 401 in api.js) den Cache leeren kann.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: shouldRetryQuery }
  }
});
