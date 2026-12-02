// Backend-MeDto (GET/PATCH /me) → Profilform der App
export const mapMe = (me) => ({
  id: me.id,
  email: me.email,
  name: me.name,
  username: me.username,
  avatar: me.image,
  description: me.bio,
  level: me.progress.level,
  profileXp: me.progress.currentXp,
  maxXp: me.progress.nextLevelXp,
  lifepoints: me.progress.lifepoints,
  totalEarnedLifepoints: me.progress.totalEarnedLifepoints,
  streak: me.progress.streak,
  counts: me.counts
});

// Formular „Profil bearbeiten“ → PATCH /me (Avatar läuft später über POST /media/uploads)
export const toUpdateMeBody = ({ name, username, description }) => ({
  name: name?.trim(),
  username: username?.trim(),
  bio: description ?? ""
});
