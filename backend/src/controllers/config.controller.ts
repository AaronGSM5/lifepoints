import Features from "@/config/features.js";

// Öffentlich (ohne Auth), weil die App die Flags schon vor dem Login braucht.
const getConfig = (req, res) => {
  res.status(200).json({ features: Features.getFeatureFlags() });
};

export default { getConfig };
