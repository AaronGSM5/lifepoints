import AlbumVariant from "./variants/AlbumVariant";
import BalanceVariant from "./variants/BalanceVariant";
import BentoVariant from "./variants/BentoVariant";
import BingoVariant from "./variants/BingoVariant";
import BoardVariant from "./variants/BoardVariant";
import BudgetVariant from "./variants/BudgetVariant";
import ChatVariant from "./variants/ChatVariant";
import ChipsVariant from "./variants/ChipsVariant";
import DeckVariant from "./variants/DeckVariant";
import DeparturesVariant from "./variants/DeparturesVariant";
import DoorsVariant from "./variants/DoorsVariant";
import DuelVariant from "./variants/DuelVariant";
import FlipVariant from "./variants/FlipVariant";
import GalleryVariant from "./variants/GalleryVariant";
import GardenVariant from "./variants/GardenVariant";
import HoneycombVariant from "./variants/HoneycombVariant";
import ListVariant from "./variants/ListVariant";
import MagazineVariant from "./variants/MagazineVariant";
import MenuVariant from "./variants/MenuVariant";
import MoodVariant from "./variants/MoodVariant";
import MosaicVariant from "./variants/MosaicVariant";
import OrbitVariant from "./variants/OrbitVariant";
import PathVariant from "./variants/PathVariant";
import PlaylistVariant from "./variants/PlaylistVariant";
import RailsVariant from "./variants/RailsVariant";
import ReceiptVariant from "./variants/ReceiptVariant";
import SearchVariant from "./variants/SearchVariant";
import ShuffleVariant from "./variants/ShuffleVariant";
import SidebarVariant from "./variants/SidebarVariant";
import SpotlightVariant from "./variants/SpotlightVariant";
import StoriesVariant from "./variants/StoriesVariant";
import TableVariant from "./variants/TableVariant";
import TreemapVariant from "./variants/TreemapVariant";
import WalletVariant from "./variants/WalletVariant";
import WeekVariant from "./variants/WeekVariant";

// Alle Darstellungen des Katalogs; Name und Beschreibung stehen in tasks.json unter catalogVariants.<key>.
// series gruppiert die Liste im Bottom Sheet (1 = erste Runde, 2 = neue Ansätze, 3 = Experimente).
export const CATALOG_VARIANTS = [
  { key: "rails", icon: "right", component: RailsVariant, series: 1 },
  { key: "list", icon: "fileText", component: ListVariant, series: 1 },
  { key: "bento", icon: "square", component: BentoVariant, series: 1 },
  { key: "deck", icon: "target", component: DeckVariant, series: 1 },
  { key: "spotlight", icon: "star", component: SpotlightVariant, series: 1 },
  { key: "gallery", icon: "flower", component: GalleryVariant, series: 1 },
  { key: "path", icon: "trophy", component: PathVariant, series: 1 },
  { key: "mosaic", icon: "archive", component: MosaicVariant, series: 1 },
  { key: "chips", icon: "leaf", component: ChipsVariant, series: 1 },
  { key: "magazine", icon: "book", component: MagazineVariant, series: 1 },
  { key: "orbit", icon: "globe", component: OrbitVariant, series: 2 },
  { key: "shuffle", icon: "gamingCat", component: ShuffleVariant, series: 2 },
  { key: "table", icon: "statsChart", component: TableVariant, series: 2 },
  { key: "board", icon: "filter", component: BoardVariant, series: 2 },
  { key: "stories", icon: "camera", component: StoriesVariant, series: 2 },
  { key: "bingo", icon: "gem", component: BingoVariant, series: 2 },
  { key: "treemap", icon: "fire", component: TreemapVariant, series: 2 },
  { key: "wallet", icon: "wallet", component: WalletVariant, series: 2 },
  { key: "sidebar", icon: "expand", component: SidebarVariant, series: 2 },
  { key: "album", icon: "bookmark", component: AlbumVariant, series: 2 },
  { key: "duel", icon: "remix", component: DuelVariant, series: 3 },
  { key: "mood", icon: "happy", component: MoodVariant, series: 3 },
  { key: "budget", icon: "timer", component: BudgetVariant, series: 3 },
  { key: "receipt", icon: "shopping", component: ReceiptVariant, series: 3 },
  { key: "doors", icon: "giftCat", component: DoorsVariant, series: 3 },
  { key: "flip", icon: "reset", component: FlipVariant, series: 3 },
  { key: "departures", icon: "time", component: DeparturesVariant, series: 3 },
  { key: "menu", icon: "foodCat", component: MenuVariant, series: 3 },
  { key: "garden", icon: "sun", component: GardenVariant, series: 3 },
  { key: "balance", icon: "heart", component: BalanceVariant, series: 3 },
  { key: "search", icon: "search", component: SearchVariant, series: 3 },
  { key: "week", icon: "calendar", component: WeekVariant, series: 3 },
  { key: "chat", icon: "chat", component: ChatVariant, series: 3 },
  { key: "playlist", icon: "music", component: PlaylistVariant, series: 3 },
  { key: "honeycomb", icon: "candy", component: HoneycombVariant, series: 3 }
];

export const DEFAULT_CATALOG_VARIANT = CATALOG_VARIANTS[0].key;

export const findVariant = (key) => CATALOG_VARIANTS.find((variant) => variant.key === key) ?? CATALOG_VARIANTS[0];
