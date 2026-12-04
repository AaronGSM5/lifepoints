import { QueryClient } from "@tanstack/react-query";

// Ein QueryClient für die ganze App. Liegt in einem eigenen Modul, damit auch Code außerhalb von React
// (z. B. der Logout bei 401 in api.js) den Cache leeren kann.
export const queryClient = new QueryClient();
