import BentoVariant from "./variants/BentoVariant";
import ChipsVariant from "./variants/ChipsVariant";
import DeckVariant from "./variants/DeckVariant";
import GalleryVariant from "./variants/GalleryVariant";
import ListVariant from "./variants/ListVariant";
import MagazineVariant from "./variants/MagazineVariant";
import MosaicVariant from "./variants/MosaicVariant";
import PathVariant from "./variants/PathVariant";
import RailsVariant from "./variants/RailsVariant";
import SpotlightVariant from "./variants/SpotlightVariant";

// Alle Darstellungen des Katalogs; Name und Beschreibung stehen in tasks.json unter catalogVariants.<key>
export const CATALOG_VARIANTS = [
  { key: "rails", icon: "right", component: RailsVariant },
  { key: "list", icon: "fileText", component: ListVariant },
  { key: "bento", icon: "square", component: BentoVariant },
  { key: "deck", icon: "target", component: DeckVariant },
  { key: "spotlight", icon: "star", component: SpotlightVariant },
  { key: "gallery", icon: "flower", component: GalleryVariant },
  { key: "path", icon: "trophy", component: PathVariant },
  { key: "mosaic", icon: "archive", component: MosaicVariant },
  { key: "chips", icon: "leaf", component: ChipsVariant },
  { key: "magazine", icon: "book", component: MagazineVariant }
];

export const DEFAULT_CATALOG_VARIANT = CATALOG_VARIANTS[0].key;

export const findVariant = (key) => CATALOG_VARIANTS.find((variant) => variant.key === key) ?? CATALOG_VARIANTS[0];
