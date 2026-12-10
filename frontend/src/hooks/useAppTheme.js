import { Colors } from "@/constants/Colors";

// Die App hat ein festes Dark-Theme. Komponenten lesen Farben trotzdem über diesen Hook,
// damit spätere Farbthemes (V1.1) hier eingehängt werden können.
export const useAppTheme = () => Colors;
