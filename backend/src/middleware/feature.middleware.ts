import { NextFunction, Request, Response } from "express";

import { FeatureName, isFeatureEnabled } from "@/config/features.js";

// Deaktivierte Features verhalten sich nach außen so, als gäbe es die Route nicht.
export function requireFeature(feature: FeatureName) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!isFeatureEnabled(feature)) {
      return res.status(404).json({ error: "Not found" });
    }
    return next();
  };
}
