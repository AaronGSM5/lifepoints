// Inter-Schnitte, geladen in src/app/_layout.jsx. Nie fontWeight verwenden: bei eigenen Fonts greift es auf Android nicht.
export const FontFamily = {
  regular: "Inter-Regular",
  semiBold: "Inter-SemiBold",
  bold: "Inter-Bold"
};

// Schriftstufen für AppText (type). Text-Styles nutzen nur diese Stufen, keine eigenen fontSize/lineHeight.
export const Typography = {
  display: { fontSize: 40, lineHeight: 48, fontFamily: FontFamily.bold },
  h1: { fontSize: 32, lineHeight: 40, fontFamily: FontFamily.bold },
  h2: { fontSize: 22, lineHeight: 28, fontFamily: FontFamily.bold },
  title: { fontSize: 18, lineHeight: 24, fontFamily: FontFamily.semiBold },
  body: { fontSize: 16, lineHeight: 22, fontFamily: FontFamily.regular },
  bodySmall: { fontSize: 14, lineHeight: 20, fontFamily: FontFamily.regular },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: FontFamily.regular },
  small: { fontSize: 12, lineHeight: 16, fontFamily: FontFamily.regular }
};
