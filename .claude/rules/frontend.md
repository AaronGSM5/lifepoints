---
paths:
  - "frontend/**"
---

# Frontend-Regeln

- **Kein `Alert.alert` für Rückmeldungen oder Rückfragen.** Im Web erscheint es nicht, Buttons darin sind dort unerreichbar. Fehler inline mit `FormError` (`@/components/auth/FormError`) anzeigen, Erfolg als Text, Rückfragen als Box direkt am Button.
- Der app-weite `QueryClient` kommt aus `src/api/client/queryClient.js`, kein zweites `new QueryClient()` in App-Code (Tests dürfen eigene bauen).
- Async-Handler in Screens: `try/catch`, Netzwerkfehler als `t("auth:Something went wrong. Please try again.")` o. ä. inline zeigen, `console.error` mit kurzer deutscher Beschreibung.
- **i18n**: Jeder neue UI-Text als Key in `public/locales/de` **und** `en`, im passenden Namespace. Keys sind der englische Text. Keine hart codierten deutschen Strings im JSX. Im Test liefert der `t`-Mock den Key zurück (mit Namespace-Präfix, z. B. `auth:...`).
- In Tests `global.fetch` oder andere Globals nach dem Test wiederherstellen; Mocks in `beforeEach` zurücksetzen (`jest.clearAllMocks`, bei `mockImplementation` `mockReset`).
- better-auth und `@better-auth/expo` sind auf eine exakte Version gepinnt, gleich wie im Backend. Nur gemeinsam mit dem Backend anheben.
