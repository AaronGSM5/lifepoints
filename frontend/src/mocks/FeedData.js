// Feste Abstände relativ zum Laden des Moduls, damit der Feed realistische Zeitangaben zeigt
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const ago = (ms) => new Date(Date.now() - ms).toISOString();

export const mockFeedItems = [
  {
    id: 1,
    createdAt: ago(12 * MINUTE),
    type: 'video',
    username: 'LifePoints_Dev',
    badge: 'badge_elite',
    description: 'Erster Video-Feed Test! 🚀🎥',
    videoUrl: require("@/../public/assets/posts/testVideo.mp4"),
    thumbnail: require("@/../public/assets/posts/sportSelfie1.jpeg"),
    avatar: 'https://i.pravatar.cc/150?u=LifePoints_Dev'
  },
  {
    id: 2,
    createdAt: ago(25 * MINUTE),
    type: 'image',
    username: 'Velo_Mind',
    badge: 'badge_elite',
    description: 'You vs You',
    // TEMPORÄR (nur zum Testen des Lade-Skeletons): AppImage ignoriert die Lade-Events → Skeleton bleibt
    image: { debugNeverLoad: true },
    avatar: 'https://i.pravatar.cc/150?u=Velo_Mind'
  },
  {
    id: 3,
    createdAt: ago(2 * HOUR),
    type: 'image',
    username: 'Velo_Mind',
    badge: 'badge_elite',
    description: 'Plants are so beautifull :)',
    image: require("@/../public/assets/posts/plantSeed.webp"),
    avatar: 'https://i.pravatar.cc/150?u=Velo_Mind'
  },
  {
    id: 4,
    createdAt: ago(3 * HOUR),
    type: 'image',
    username: 'Velo_Mind',
    badge: 'badge_elite',
    description: 'You vs You',
    image: require("@/../public/assets/posts/sportSelfie2.jpg"),
    avatar: 'https://i.pravatar.cc/150?u=Velo_Mind'
  },
  {
    id: 5,
    createdAt: ago(5 * HOUR),
    type: 'video',
    username: 'LifePoints_Dev',
    badge: 'badge_elite',
    description: 'Zweiter Video-Feed Test! 🚀🎥',
    videoUrl: require("@/../public/assets/posts/testVideo2.mp4"),
    thumbnail: require("@/../public/assets/posts/sportSelfie1.jpeg"),
    avatar: 'https://i.pravatar.cc/150?u=LifePoints_Dev'
  },
  {
    id: 6,
    createdAt: ago(9 * HOUR),
    type: 'image',
    username: 'PixelPionier',
    badge: 'badge_rookie',
    description: 'Feeling soo relaxed now. Recommend it!',
    image: require("@/../public/assets/posts/stretchMoment.webp"),
    avatar: 'https://i.pravatar.cc/150?u=PixelPionier'
  },
  {
    id: 7,
    createdAt: ago(1 * DAY),
    type: 'image',
    username: 'PixelPionier',
    badge: 'badge_rookie',
    description: 'Happy mothers day',
    image: require("@/../public/assets/posts/digitalThanks.webp"),
    avatar: 'https://i.pravatar.cc/150?u=PixelPionier'
  },
  {
    id: 8,
    createdAt: ago(1 * DAY + 4 * HOUR),
    type: 'image',
    username: 'PixelPionier',
    badge: 'badge_rookie',
    description: 'Best Run EVER!',
    image: require("@/../public/assets/posts/sportSelfie1.jpeg"),
    avatar: 'https://i.pravatar.cc/150?u=PixelPionier'
  },
  {
    id: 9,
    createdAt: ago(2 * DAY),
    type: 'image',
    username: 'Nox_Echo',
    badge: 'badge_grinder',
    description: 'Always think about the ones who have less',
    image: require("@/../public/assets/posts/spreadJoy.webp"),
    avatar: 'https://i.pravatar.cc/150?u=Nox_Echo'
  },
  {
    id: 10,
    createdAt: ago(3 * DAY),
    type: 'image',
    username: 'Nox_Echo',
    badge: 'badge_grinder',
    description: 'Take care of your City!',
    image: require("@/../public/assets/posts/natureCleaning.webp"),
    avatar: 'https://i.pravatar.cc/150?u=Nox_Echo'
  },
  {
    id: 11,
    createdAt: ago(5 * DAY),
    type: 'image',
    username: 'Nox_Echo',
    badge: 'badge_grinder',
    description: 'Healthy Meal',
    image: require("@/../public/assets/posts/cooking.webp"),
    avatar: 'https://i.pravatar.cc/150?u=Nox_Echo'
  },
  {
    id: 12,
    createdAt: ago(9 * DAY),
    type: 'image',
    username: 'Zest_Runner',
    badge: null,
    description: 'Helping the homeless',
    image: require("@/../public/assets/posts/helping.jpg"),
    avatar: 'https://i.pravatar.cc/150?u=Zest_Runner'
  },
];