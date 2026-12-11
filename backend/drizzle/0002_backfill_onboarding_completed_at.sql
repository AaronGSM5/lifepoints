-- Bestehende Konten haben die App schon vor dieser Änderung genutzt: Onboarding gilt als erledigt.
-- Nur neue Konten (onboarding_completed_at = null) bekommen die Einführung nach dem ersten Login.
UPDATE "users" SET "onboarding_completed_at" = "created_at" WHERE "onboarding_completed_at" IS NULL;
