# Design-Bestandsaufnahme LifePoints (Frontend, Branch `develop`)

Stand: 2026-12-07 · Grundlage: Code auf `develop` (Commit 5be38e6), Web-Export mit Screenshots (390×844).
Regel: **Der Code ist die Quelle der Wahrheit.** Diese Liste beschreibt den Ist-Zustand und markiert, wo die alte `frontend/DESIGN.md` oder der Design-Abschnitt der `CLAUDE.md` davon abweichen. Nichts wurde geändert.

Legende: ✅ Doc stimmt · ⚠️ Doc weicht ab · ❌ Doc beschreibt etwas, das es im Code nicht gibt · 🔎 Inkonsistenz im Code selbst

---

## 1. Theme-Mechanik

| Thema | Ist-Zustand im Code |
|---|---|
| Zugriff | `useAppTheme()` (`src/hooks/useAppTheme.js`) liefert `DarkTheme` oder `LightTheme` + Akzent-Override + `primaryAccentText` + `isDark`. |
| Dark/Light | `isDarkMode` im UI-Slice, Default `true`, persistiert. `toggleDarkMode` existiert, wird aber **nirgends in der UI aufgerufen**. Der Appearance-Eintrag in den Settings ist auskommentiert (`MockData.js:452`). → Light Mode ist im MVP praktisch **nicht erreichbar**, aber im Code halb gepflegt. |
| Akzent-Themes | `colorThemes` in `useAppTheme`: `default_green`, `blue_dark`, `purple_dark`, `orange_light`, `pink_dark`. `setColorTheme` wird nirgends aufgerufen. Laut `MVP-SCOPE.md` sind „Farbthemes/App-Icon“ **V1.1**. → Akzent ist technisch variabel, im MVP immer Grün. |
| 🔎 Fallback | `useAppTheme` fällt auf `"orange_light"` zurück, wenn `activeColorThemeId` fehlt; der Store-Default ist `"default_green"` und der Wert wird **nicht** persistiert (fehlt in `partialize`). Praktisch greift immer der Store-Default, der Fallback ist aber irreführend. |
| `app.json` | `userInterfaceStyle: "automatic"`, Splash-Hintergrund `#0F1729` (= `background`). Die System-Einstellung wird nicht ausgewertet. |
| Kontrast-Helfer | `ensureContrast`, `getContrastRatio`, `addOpacity` in `src/utils/colorHelpers.js`. `primaryAccentText` = Akzent, bis 4.5:1 auf `background` erreicht ist. |

## 2. Farben

### 2.1 Tokens im Code (`src/constants/Colors.js`)

| Token | Dark | Light | Verwendung (Dateien) | Rolle laut Code |
|---|---|---|---|---|
| `text` | `rgb(248,250,252)` #F8FAFC | `rgb(15,23,41)` | 19 | Standardtext, inaktive Navbar-Icons |
| `muted` | `rgba(248,250,252,.5)` | `rgba(15,23,41,.65)` | 24 | Caption, Placeholder, disabled, Ghost-Button |
| `background` | `rgb(15,23,41)` #0F1729 | `rgb(248,250,252)` | 15 | Screen-Hintergrund, Toolbar, Sheets, Modals, Popup |
| `backgroundBottom` | `rgb(18,18,18)` #121212 | `rgb(138,153,156)` | 1 | Unteres Ende des Screen-Verlaufs (`ScreenWrapper`) |
| `primary` | `rgb(26,34,53)` #1A2235 | `#FFFFFF` | 8 | **Flächenfarbe** (Karten 60 % Deckkraft, Avatar-Hintergrund) – kein Akzent! |
| `secondary` | `rgb(36,53,82)` #243552 | `rgb(173,186,202)` | 6 | **Flächenfarbe** (Kartenrand 70 %, HistoryCard) |
| `primaryAccent` | `rgb(47,196,146)` **#2FC492** | gleich | 30 | CTAs (Verlauf 100→75 %), aktive Tabs, Fokus/Selected-Rand, Fortschritt |
| `primaryAccentText` | abgeleitet | abgeleitet | 17 | Akzent als Text/Icon/Link |
| `secondaryAccent` | `rgb(255,0,255)` #FF00FF | gleich | **0** | ungenutzt |
| `gold` | `#FFD700` | gleich | 3 | StatCard, LevelUp-Icon, Avatar-Rahmen „Zenit-Gold“ |
| `success` | `rgb(0,240,160)` | `rgb(0,200,130)` | 2 | Passwortregeln, Erfolgsscreen |
| `warning` | `rgb(255,90,90)` | `rgb(220,38,38)` | 8 | Fehler, Logout, Validierung, Notification-Punkt. Faktisch **error/danger** |
| `separator` | `rgba(255,255,255,.08)` | `rgba(0,0,0,.06)` | 10 | Trennlinien, Outline-Badges, disabled-Fläche |
| `inputBorder` | `rgba(255,255,255,.1)` | `rgba(0,0,0,.05)` | 1 | Input-Rand |
| `glas` | `rgba(255,255,255,.05)` | `rgba(255,255,255,.7)` | 14 | Secondary-Button, Input, EmptyView-Icon, Glasflächen |
| `backdrop` | `rgba(0,0,0,.3)` | gleich | 1 | Bottom-Sheet und Popup |
| `darkBg` | `#000418` | – | **0** | ungenutzt, nur im DarkTheme |

### 2.2 Abgleich mit der alten DESIGN.md / CLAUDE.md

- ❌ Die DESIGN.md hat ~60 Material-3-Tokens (`surface-container-high`, `on-tertiary-fixed-variant` …). **Keiner davon existiert im Code.** Die Namen der Code-Tokens kommen im Frontmatter nicht vor.
- ⚠️ Mint: Doc und CLAUDE.md nennen `#55e0ac`, der Code nutzt **`#2FC492`** (das ist im Doc `primary-container`).
- ⚠️ Pink: Doc `#ffabf3` / `#fe00fe`, Code `#FF00FF`. Wird **nirgends verwendet**. Die Regel „Pink für Badges und Alerts“ wird im Code nicht befolgt: Alerts sind `warning` (Rot), Badges sind Grün oder Glas.
- ⚠️ Gold: Doc `#ecc700`, Code `#FFD700`. Laut Doc für „Premium und Tracking“; im Code nur für Level/Trophäen-artige Elemente (Premium gibt es im MVP nicht).
- ⚠️ Error: Doc `#F00000`, Code `warning` = `rgb(255,90,90)`. Der Name „warning“ passt nicht zur Rolle (Fehler).
- ⚠️ Hintergrund: Doc `#0b1325`, Code `#0F1729` (Doc nennt beide an verschiedenen Stellen).
- ✅ `#1A2235`/`#243552` als Flächenstufen, `glass` 5 % Weiß, `border-standard` 8 % Weiß – Werte stimmen, Namen nicht.
- ❌ Light Theme fehlt im Doc komplett.

### 2.3 Hardcodierte Farben außerhalb der Tokens (🔎)

Ohne Mock/Katalog-Daten rund 50 Literale in ~25 Dateien. Die wichtigsten Gruppen:

- **Weiß/Schwarz als Icon- oder Textfarbe**: `#fff`, `#FFF`, `#000`, `"black"`/`"white"`, `"gray"` (TaskSelector, MediaUploader, StatusBadge, FeedImageContainer, edit-profile, ProfileHeader, PasswordInput, AppBadge-primary).
- **Overlays/Scrims** in fünf Stärken: `rgba(0,0,0,.3)` (Token), `.4` (AppIconButton), `.5` (AppModal), `.7` (MediaUploader), `.8` (LevelUpModal).
- **Navbar-Glas**: eigene Verläufe und Ränder aus Weiß 2–10 % und Schwarz 8–10 % (`Navbar.jsx`), nur für Dark gedacht, auch im Light Mode aktiv.
- **Einzelfarben**: `#333` (LevelProgress-Track), `#335399` (Ende des XP-Verlaufs), `#2a2a2acb` (Share-Button im Profil), `#3f3f46` (Switch-Track), `rgba(76,150,160,.08)` (InviteFriendCard), `rgba(18,18,18,.6)` (DetailScreen-Verlauf), `#1e293b` (Fallback LevelUpModal), `#ff0000` (Fallback Badge-Punkt).
- **AppBadge `secondary`**: eigenes Neongrün `#00FF7F` mit 20 %/80 % – weder Akzent noch `success`.
- **Support-Screen**: Tailwind-Farben `#3b82f6`, `#f59e0b`, `#10b981`, `#ef4444` für Kategorien.
- **Markenfarben**: Spotify `#1DB954` (auch für das „journal“-Icon in `iconMap.jsx`).

### 2.4 Datengetriebene Farbpaletten (gehören eher in Kataloge als ins Theme)

- **Level-Tiers** (`Progression.js`): Couch `#94A3B8`, Rising `#FACC15`, Boost `#FB923C`, Focus `#38BDF8`, Pro `#4ADE80`, Elite `#2DD4BF`, Olympus `#A855F7`, Zenith `#F43F5E` (Tailwind-400er-Töne).
- **Avatar-Rahmen** (`useAvatarFrames.js`): `#bdc3c7`, `#00E5FF`, `#FF8E00`, `#A855F7`, `gold`. Customizables sind laut MVP-Scope V1.1, der Hook wird aber in ProfileHeader genutzt.
- **Badge-Daten** aus `src/mocks/Customizables` (StatusBadge, Hexagon mit eigener Farbe).

### 2.5 Kontraste (berechnet)

| Paar | Dark | Light |
|---|---|---|
| Akzent auf `background` | 8.03 ✅ | **2.13** ❌ (→ `primaryAccentText` wird abgedunkelt) |
| `muted` auf `background` / Karte | 5.06 / 4.83 ✅ | 5.47 ✅ |
| Dunkler Text auf Akzent (Primärbutton) | 8.03 ✅ | gleich |
| Weiß auf Akzent | **2.13** ❌ | – |
| `gold` auf `background` | 12.74 ✅ | **1.34** ❌ |
| `success` auf `background` | 11.89 ✅ | **2.09** ❌ |
| `warning` auf `background` | 5.84 ✅ | 4.62 ✅ |
| Pink auf `background` | 5.70 ✅ | – |

`Colors.test.js` prüft `text`, `muted`, `warning` auf `background`, `text` auf `primary` und den Primärbutton. Gold, Success und Akzent im Light Mode sind nicht abgedeckt.

## 3. Typografie

### 3.1 Im Code

- Schrift: **Inter**, geladen in `src/app/_layout.jsx` als `Inter-Regular` (400), `Inter-SemiBold` (600), `Inter-Bold` (700). Kein Medium.
- Skala `src/constants/Typography.js` (nur Größe/Zeilenhöhe, kein Gewicht, kein Letter-Spacing):

| Typ | Größe/Zeile | Gewicht (über `AppText`) | Nutzungen |
|---|---|---|---|
| `h1` | 32/40 | Bold | 11 |
| `h2` | 22/28 | Bold | 2 |
| `title` | 18/24 | SemiBold | 11 |
| `body` (Default) | 16/22 | Regular | Default + 9 explizit |
| `caption` | 13/18 | Regular, Farbe `muted` | 36 |

- `bold`-Prop erzwingt Inter-Bold (42 Stellen). SemiBold gibt es nur über `title`.
- `h1/h2/title` werden automatisch als Überschrift für Screenreader markiert.

### 3.2 Abweichungen

- 🔎 **Ungültiger Typ**: `type="heading"` (`auth/email-verification.jsx:110`) existiert in `Typography` nicht, fällt auf Systemgröße ohne Zeilenhöhe zurück. (Korrektur: `type="earn"` in `task/[id].jsx` ist die Prop von `HistoryCard` (earn/spend), kein AppText-Typ.)
- 🔎 **~50 inline `fontSize`-Werte**: 9, 10, 12, 13, 14, 15, 16, 18, 22, 28, 32, 36, 40, 48, 80. Häufigste: 14 (11×), 16 (9×), 12 (8×). 14 und 12 fehlen in der Skala, werden aber oft gebraucht (Button `sm` = 12, Badge = 13 uppercase, Avatar-Initialen).
- 🔎 Roher `<Text>` statt `AppText` nur für Emojis (privacy, language) – unkritisch.
- ⚠️ Alte DESIGN.md: 9 Stufen (`headline-xl` 48 … `caption` 12) mit Letter-Spacing und Gewichten; der Code hat 5 Stufen, kein Letter-Spacing (außer Badge 0.5). Doc enthält zudem einen YAML-Fehler (`fontWeight` doppelt bei `headline-md`).

## 4. Abstände und Layout

- `Spacing.js`: `xs 4`, `sm 8`, `md 16`, `lg 24`, `xl 32`. **Sehr konsequent genutzt** (≈300 Token-Verwendungen, nur ~20 rohe Zahlen).
- Off-Grid-Rechnungen: `Spacing.sm + 2/+4`, `Spacing.xs + 2`, `Spacing.md - 4` (vor allem AppButton-Paddings → 6/10/12 px).
- `marginTop/Bottom/Vertical` 107×, `gap` 59× – die CLAUDE.md-Regel „gap am Parent statt Margins“ ist erst teilweise umgesetzt.
- **Screen-Ränder**: 16 px seitlich (`ScreenWrapper`, Varianten `tab`, `stack`, `plain`). ⚠️ Doc sagt 24 px Container-Margin und beschreibt ein 12/8/4-Spalten-Grid für Desktop/Tablet/Mobile – im Code gibt es **kein Spalten-Grid** und keine Breakpoints.
- **Screen-Varianten** (`SCREEN_VARIANTS`): `tab`, `list`, `stack`, `plain`, `immersive` – im Doc nicht erwähnt.
- Weitere Layout-Bausteine: `SegmentedTabScreen` (Tasks: Today/Catalog), `DetailScreen` (Bild-Hero mit Verlauf, Loading/Not-found), `AnimatedScreenList`, `ScreenFooter`.
- Hintergrund: jeder Screen bekommt einen **vertikalen Verlauf** `background → backgroundBottom` (Navy → fast Schwarz). Im Doc nicht beschrieben.

## 5. Radien

- Tokens: `sm 8`, `md 12`, `lg 20`, `full 9999`. Nutzung: `full` 24×, `lg` 8×, `md` 5×, `sm` 2×.
- Rohe Werte: 2, 4, 7, 8, 12, 16, 18, 20, 23, 25, 35, 40, 50, 55. Viele davon sind Kreise (Hälfte der Größe), aber 35 (Navbar, eigentlich Pill), 16/18/23/25 sind echte Abweichungen.
- Formensprache im Ist-Zustand: **Buttons, Badges, Navbar, Chips, Avatare = Pill/rund**; **Karten, Inputs, Sheets, Modals = 20**; Popup 12; Checkbox 7.
- ⚠️ Doc: Basis `0.5rem` (8 px) für Buttons/Inputs/Karten und `rem`-Einheiten. Code: Buttons Pill, Inputs/Karten 20 px, RN kennt kein `rem`.

## 6. Tiefe, Glas, Schatten

- **Ebenen im Code**: Screen-Verlauf → Karte (`primary` 60 % + Rand `secondary` 70 % + Schatten) → Glasflächen (`glas` 5 % Weiß) → Sheet/Modal (`background` + Scrim).
- **Echter Blur** nur in: Navbar (`BlurView` 80, `systemChromeMaterialDark`) und optional AppInput (`blur`-Prop). Modals, Sheets, Popup und Toolbar haben **keinen** Blur, sondern deckendes `background`. ⚠️ Doc: „Overlays nutzen glass mit blur(12px)“.
- **Schatten**: 11 verschiedene Definitionen, alle schwarz, z. T. mit seitlichem Versatz (`-2px 0px 5px` bei Karte/Input). ⚠️ Doc: „Ambient Shadows, leicht navy getönt“ – nicht umgesetzt.
- Glow nur bei Avatar-Rahmen (`0 0 10px <frameColor>`) und StatCard-Textschatten.

## 7. Komponenten (Ist-Zustand)

| Komponente | Varianten/Größen | Stil |
|---|---|---|
| `AppButton` | `primary`, `secondary`, `outline`, `ghost` · `sm`, `md`, `lg` · Icon-only 32/42/52 | Pill; Primary = Akzent-Verlauf (100→75 %, diagonal) mit **dunklem Text** (`LightTheme.text`); Secondary = `glas`; Outline = 1px Akzent; Ghost = transparent, `muted`-Text; disabled = `separator` + 70 %; Press = Scale 0.95 (Spring); Overrides `bgColor`, `borderStyle`, `textStyle` |
| `AppIconButton` | – | Kreis, Dark: Schwarz 40 %, Light: `glas`; Android-Ripple |
| `BaseCard` | `onPress`, `isSelected`, `disabled`, `padding` (Default 16) | Radius 20, `primary` 60 %, Rand `secondary` 70 %; selected = Akzent-Rand + Akzent 10 %; pressed = 80 % + Scale 0.98 |
| `AppInput` | `label`, `icon`, `rightIcon`, `error`, `isValid`, `blur`, `isForm`, Zeichenzähler | Radius 20, `glas`, Rand `inputBorder`; Fokus = Akzent-Rand + Akzent 5 %; Fehler = `warning`-Rand + 5 %. ⚠️ Doc: Fokus mit Glow, Fill `surface-secondary` |
| `AppBadge` | `primary`, `secondary`, `outline`, `glas` | Pill, Caption Bold uppercase 13, Letter-Spacing 0.5; `secondary` mit eigenem Neongrün (🔎) |
| `AppText` | `h1`, `h2`, `title`, `body`, `caption`, `bold`, `onPress` (Link) | siehe Typografie |
| `AppModal` | – | `background`, Radius 20, 80 % Breite, Scrim Schwarz 50 %, Fade |
| `BaseBottomSheet` | – | `background`, oberer Radius 20, max. 80 % Höhe, Drag-Handle 40×4, Scrim-Token |
| `AppPopupMenu` | – | `background`, Rand `separator`, Radius 12, nativer Schatten |
| Weitere | `AppCheckbox`, `AppSkeleton` (Moti-Skeleton, dark/light), `Avatar` (36/40/120), `EmptyView`, `StatCard`, `HistoryCard`, `SectionHeader`, `ScreenTitle`, `Separator`, `SelectableOptionCard`, `CategoryButtons`, `LpPoints`/`LpLogo`, `AnimatedLpReward`, `StatusBadge` (Hexagon), `BackButton`, `CloseButton`, `ConfirmableIcon` | |

🔎 Eigene Buttons neben `AppButton`: Mehrere Komponenten bauen akzentfarbige Flächen selbst (TaskSelector, ConfirmableIcon, LevelUpModal, QuestItem, ActiveTaskHeader, ProfileHeader, LpChart, edit-profile). `TouchableOpacity` (11 Dateien) und `Pressable` (17) werden gemischt; Press-Feedback variiert (Opacity 0.7/0.8/0.9, Scale 0.95/0.98). In `email-verification.jsx` gibt es ungenutzte Button-Styles mit weißem Text auf Akzent (Kontrast 2.13).

## 8. Globale Elemente

### Toolbar (`src/components/layout/Toolbar.jsx`)
- Deckend `background` + Schatten `0 0 5px` Schwarz 45 %, absolut oben, über Safe Area.
- Links: auf Haupt-Tabs **LP-Stand** (`LpPoints`), sonst **Zurück-Button**.
- Mitte: **Logo-Bild** `lifepointsLogo.png` (Schriftzug, max. 110 px breit).
- Rechts: auf Profil **Settings-Zahnrad**, auf anderen Haupt-Tabs **„+“ (Post erstellen)**, sonst Platzhalter.
- Auf `/home` blendet sie sich beim Scrollen aus (diffClamp).
- ⚠️ Doc: „3D-Ribbon-Loop-Logo in der Mitte“, rechts „+“ **und Suche“**, „auf allen Screens identisch“. Im Code keine Suche, Inhalt je nach Route verschieden.

### Navbar (`Navbar.jsx`, `NavbarItem.jsx`)
- Schwebende Pille, 20 px seitlich, Höhe 65, Radius 35, `BlurView` + vier Verlaufsebenen + mehrfarbiger Rand + Schatten.
- **4 Tabs: Home, Tasks (Herz+), Social (Gruppe), Profil.** Icons 26 px, Remix-Icons; aktiv = gefüllt + Akzent, inaktiv = Outline + `text`.
- Tap: Haptik (light) + Pop-Animation (1.15, 2×150 ms, respektiert Reduce Motion).
- Unread-Punkt 8 px in `warning` am Profil-Tab.
- ❌ Doc: Tabs „Home, Heart, Communities, Bag, Profile“ und ein doppelter, leerer Navbar-Abschnitt. Communities und Shop gibt es im MVP nicht.

## 9. Icons, Bilder, Assets

- Icon-System: `Icon` (`src/components/icons/Icon.jsx`) mit `IconMap` (~100 Namen) auf **Remix Icon** (`react-native-remix-icon`), `outline`-Prop schaltet `-line`/`-fill`. Fallback Ionicons `help-circle-outline`. Default 24 px, Farbe `text`. Klickbare Icons haben hitSlop 15 und warnen ohne Label.
- Bilder über `AppImage` (expo-image) mit `alt`-Prop. Aktuell setzt **keine** Stelle `alt` → alle Bilder gelten als dekorativ.
- Assets: Logo-PNG, App-Icons (inkl. `icon-dark.png`), Banner, Post-Beispielbilder, Trophäen-PNGs, Onboarding nutzt Emoji/Illustration (🌍).
- Lottie ist eingebunden (1 Stelle), `LinearGradient` in 5 Komponenten.

## 10. Motion und Haptik

- RN `Animated` in 18 Dateien, Reanimated in 2, Lottie in 1.
- Dauern: 100, 150, 200, 250, 300, 350, 1000, 1500, 1800 ms – kein Token-Set.
- Muster: Press-Scale (Button 0.95 Spring, Card 0.98), Navbar-Pop, Toolbar-Hide-on-Scroll, LP-Reward-Animation, Sheet-Fade/Slide.
- `useReducedMotion` in 6 Dateien. 🔎 Ohne Reduce-Motion-Check animieren: `email-verification`, `LevelProgress`, `PasswordRules`, `NavigationRow`, `BaseBottomSheet`.
- Haptik: `triggerHaptic(type)` in `src/utils/haptics.js` (`light`, `medium`, `success`, `error`, `warning`), kein Web.
- ❌ Motion und Haptik fehlen in der alten DESIGN.md.

## 11. Barrierefreiheit

- ✅ Der A11y-Abschnitt der alten DESIGN.md stimmt mit dem Code überein: `primaryAccentText`, Kontrast-Tests, Labels mit Dev-Warnungen (`AppButton`, `Icon`), Überschriften über `AppText`, `useReducedMotion`, `announce()` (4 Aufrufe), `alt` auf `AppImage`.
- 🔎 Lücken: Reduce Motion nicht überall (s. o.), kein `alt` gesetzt, Light-Mode-Kontraste für Gold/Success/Akzent als Fläche ungeprüft. Touch-Targets: Icon-only `sm` = 32 px + hitSlop 8, keine globale 44-px-Regel.

## 12. Inhalt, Produkt, Ton (alte DESIGN.md)

- „App Vision“: beschreibt Communities, Premium, Wrapped, Werbung, Shop – im MVP entfernt (V1.1 oder raus). Die **Produktregeln** (keine Umfrage-Optik, keine aggressive Monetarisierung) stehen auch in der CLAUDE.md.
- „Brand & Style“: „Developer-Tools, Gaming-Plattformen“, „Cyberpunk“ – generischer Stitch-Text.
- Sprache des Docs: Englisch; Code-Kommentare deutsch; UI de/en.

## 13. Visueller Eindruck aus den Screenshots

- Dunkles Navy mit Verlauf nach unten, Karten mit dünnem hellem Rand, Mint als einziger Akzent. Pink ist nirgends sichtbar.
- Primärbuttons: Mint-Verlauf, dunkler Text, Pill. Disabled-Buttons wirken grau-flach.
- Inputs als große, abgerundete Glasfelder; Auth-Screens in einer Karte.
- Light Mode (nicht erreichbar) zeigt Brüche: weiße Toolbar mit Schatten, Share-Button bleibt dunkelgrau (`#2a2a2acb`), Akzent-Text auf Hellgrau schwach, Navbar-Glas wirkt milchig.
- Social: „Find friends“ klebt direkt unter der Toolbar (wenig Abstand nach oben).
- Feed zeigt Mock-Posts, Profil/Journal Empty-States mit Icon-Kreis + CTA.

## 14. Zusammenfassung der Lücken

1. Alte DESIGN.md ≠ Code bei Token-Namen, Mint, Pink, Gold, Error, Hintergrund, Radien, Grid, Blur, Schatten, Toolbar, Navbar.
2. Code-Tokens haben irreführende Namen (`primary`/`secondary` = Flächen, `warning` = Fehler, `glas`) und tote Einträge (`secondaryAccent`, `darkBg`).
3. Typo-Skala zu klein für den Bedarf (14 und 12 fehlen), zwei ungültige Typen, viele inline Größen.
4. Keine Tokens für Scrims, Schatten, Motion-Dauern, Icon-Größen, Touch-Targets.
5. Status von Light Mode und Akzent-Themes ungeklärt (Code vorhanden, UI nicht).

---

## 15. Entscheidungen (geklärt am 2026-12-07)

1. **Light Mode**: Nur Dark. `LightTheme`, `isDarkMode`/`toggleDarkMode` und alle `isDark`-Zweige werden entfernt (bleiben in der Git-History).
2. **Akzent-Themes**: Mint ist feste Markenfarbe; `colorThemes`/`setColorTheme` entfallen. Komponenten lesen den Akzent weiter über `useAppTheme()`, damit V1.1 Farbthemes dort einhängen kann.
3. **Pink (`secondaryAccent`)**: entfernt (ebenso `darkBg`).
4. **DESIGN.md**: Nur Design (Tokens, Komponenten, Motion, A11y) plus die zwei Produktregeln, keine Produktvision. Englisch. Keine externen Design-Quellen, der Code ist die einzige Quelle.
5. **`success`**: bleibt eigene Rolle mit eigenem Wert (nicht auf `accent` gemappt).

## 16. Arbeitsplan (Branch `feature/design-system`)

Jeder Schritt mit eigenem Commit; erst Vorschlag, dann OK, dann Umsetzung und Tests.

1. ✅ Farb-Tokens: Namen und Rollen festlegen, `Colors.js` umbauen, Kontrast-Tests erweitern
   Ein Objekt `Colors`; Umbenennungen: `primary`→`surface`, `secondary`→`surfaceRaised`, `glas`→`glass`, `muted`→`textMuted`, `primaryAccent`/`primaryAccentText`→`accent`, `warning`→`error`, `separator`→`border`, `inputBorder`→`borderStrong`, neu `textOnAccent`. AppBadge-Variante `glas`→`glass`.
2. ✅ Hardcodierte Farben auf Tokens umstellen
   Weiß/Schwarz auf Akzent → `textOnAccent`, Weiß auf Fotos/Scrims → `text`, Tracks → `surfaceRaised`, Like-Herz und Support-Kategorien → `accent`, Support-Statuspunkt → `success`. Share-Button im Profil nutzt `variant="secondary"`, AppBadge-Variante `secondary` entfernt, tote Fallbacks und ungenutzte Styles gelöscht. `noHardcodedColors.test.js` verhindert neue Farbliterale; erlaubt sind nur noch Schatten, Scrims und Navbar-Glas (→ Schritt 4) und die Spotify-Markenfarbe.
3. ✅ Typografie: Skala ergänzen, ungültige Typen und inline `fontSize` bereinigen
   `Typography.js` enthält `FontFamily` (regular/semiBold/bold) und je Stufe Größe, Zeilenhöhe und Schnitt: neu `display` 40/48, `bodySmall` 14/20, `small` 12/16; `body` bleibt 16/22. `AppText` liest den Schnitt aus der Skala, fällt bei unbekanntem `type` auf `body` zurück und warnt im Dev-Build. `heading` → `h2`; 12 → `small`, 14 → `bodySmall`, 15 → `body`, 9 (LpChart) → `small`, 22/28 → `h2`, Countdown → `h1`, LevelUp → `display`. LpPoints und Avatar mappen Größen auf Typ-Namen. AppInput-Text nutzt jetzt Inter statt Systemschrift, `fontWeight` ersetzt durch `bold`. `noInlineTypography.test.js` verhindert neue `fontSize`/`lineHeight`/`fontWeight`/`fontFamily`-Werte; erlaubt sind nur Emoji-Größen (Onboarding, privacy, language, InviteFriendCard).
4. ✅ Tokens für Radien, Schatten, Scrims, Motion-Dauern
   `Radius.js` (`xs 4`, `sm 8`, `md 12`, `lg 20`, `full`) ersetzt `Spacing.borderRadius`; alle Kreise und die Navbar nutzen `full`, Checkbox 7 → `sm`. `Colors` bekommt `shadow` (Basis für Schatten) und die Scrim-Rollen `scrim` (Modal 0.5), `scrimSheet` (Bottom Sheet 0.3), `scrimStrong` (LevelUp 0.8), `overlay` (Bedienelemente auf Fotos 0.4); `backdrop` entfällt. `Shadows.js`: `card` (behält den seitlichen Versatz `-2px 0 5px`), `raised` (Toolbar, ActiveTaskHeader, NavigationRow), `floating` (Navbar, Popup-Menü), `sheet`, `glow(color)`. Navbar-Glas und Ripple über `addOpacity(text|shadow)`. `Motion.js`: `Duration` mit den bisherigen Werten exakt (100 … 1800), `Curve`, `Spring`. Ungenutztes Spotify-Icon samt Markenfarbe entfernt; `noHardcodedColors` hat keine Allowlist mehr. `noRawDesignValues.test.js` verhindert neue Radien-, Schatten-, Dauer-, Feder- und Kurvenwerte.
5. ✅ Komponenten vereinheitlichen (eigene Buttons, Press-Feedback, Reduce Motion)
   `Motion.js` bekommt `Press` (`opacity 0.7`, `scaleButton 0.95`, `scaleCard 0.98`, `cardOpacity 0.8`, `disabledOpacity 0.4`). Neues `AppPressable` (`feedback`: `opacity`, `highlight`, `none`) ersetzt alle `TouchableOpacity` und rohen `Pressable`; nur AppButton, BaseCard, AppIconButton und BaseBottomSheet nutzen `Pressable` direkt. AppIconButton dunkelt außer auf Android (Ripple) überall ab. AppButton: neue Varianten `link` (Akzent-Text, Login, Reset, SectionHeader) und `danger` (Rand `error`, beide Buttons zum Löschen des Kontos); `bgColor`, `borderStyle`, `textStyle` und `SectionHeader.rightLabelColor` entfallen. „Use a different email address“ ist ein Ghost-Button, der Kamera-Knopf in edit-profile ein Deko-Abzeichen mit dem Verlauf des primären AppButton (das ganze Avatar-Feld ist der Button; ein eigener Button darin wäre im Web ein `<button>` im `<button>`). Die Akzentflächen in TaskSelector, LevelUpModal, QuestItem, ActiveTaskHeader und LpChart sind keine Buttons und bleiben. Text auf Akzent in ConfirmableIcon und LevelUpModal → `textOnAccent`. Reduce Motion jetzt auch in email-verification, LevelProgress, PasswordRules, NavigationRow, BaseBottomSheet, Doppeltipp-Herz, LayoutAnimation (TaskSelector, PasswordInput, ActiveTaskHeader), AppImage, AppSkeleton (statische Fläche) und Modals (`animationType="none"`). `noRawPressables.test.js`, `noNestedPressables.test.js` (kein drückbares Element in einem drückbaren) und `reducedMotionCoverage.test.js` sichern das ab; Animationen am Scrollen (`Animated.event`) sind ausgenommen.
6. Neue `frontend/DESIGN.md` schreiben, Design-Abschnitt der `CLAUDE.md` anpassen, diese Datei löschen
