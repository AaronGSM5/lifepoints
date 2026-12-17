// Backend-Progress (GET /me → progress, Reward.progress aus POST /runs) → Fortschritt in der App.
// Einzige Quelle für LP, Level und XP; die App rechnet nichts mehr selbst.
export const mapProgress = (progress) => ({
  level: progress.level,
  profileXp: progress.currentXp,
  maxXp: progress.nextLevelXp,
  lifepoints: progress.lifepoints,
  totalEarnedLifepoints: progress.totalEarnedLifepoints,
  streak: progress.streak
});

// Backend-MeDto (GET/PATCH /me) → Profilform der App
export const mapMe = (me) => ({
  id: me.id,
  email: me.email,
  name: me.name,
  username: me.username,
  avatar: me.image,
  // "processing" | "rejected" | null: Status des zuletzt gespeicherten Profilbilds (GET /me → avatarStatus)
  avatarStatus: me.avatarStatus ?? null,
  description: me.bio,
  ...mapProgress(me.progress),
  counts: me.counts
});

// Formular „Profil bearbeiten“ → PATCH /me. avatarMediaId: zuvor über POST /media/uploads hochgeladenes Profilbild
export const toUpdateMeBody = ({ name, username, description }, avatarMediaId) => ({
  name: name?.trim(),
  username: username?.trim(),
  bio: description ?? "",
  ...(avatarMediaId ? { avatarMediaId } : {})
});
