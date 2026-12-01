import Features from "@/config/features.js";

const getBootstrap = () => {
  const data = {
    lifepoints: 1000,
    notifications: Features.isFeatureEnabled("notifications")
  };

  return data;
};

export default { getBootstrap };
