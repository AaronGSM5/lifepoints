import express from "express";
import TaskController from "../controllers/task.controller.js";
import UserController from "../controllers/user.controller.js";
import PageController from "@/controllers/page.controller.js";
import NotificationController from "@/controllers/notification.controller.js";
import EventController from "@/controllers/event.controller.js";
import CommunityController from "@/controllers/community.controller.js";
import ActivityController from "@/controllers/activity.controller.js";

import { authMiddleware } from "@/middleware/auth.middleware.js";
import { requireFeature } from "@/middleware/feature.middleware.js";

const router = express.Router();

router.get("/healthcheck", (req, res) => res.send("server is running"));

router.get("/tasks", TaskController.getTasks);
router.get("/tasks/limited", requireFeature("events"), (req, res) => res.send("must be implemented"));
router.get("/tasks/:id", (req, res) => res.send("must be implemented"));
router.post("/tasks/suggest", requireFeature("taskSuggestions"), (req, res) => res.send("must be implemented"));

router.post("/activities/task/:taskId", ActivityController.startTaskActivity);
router.patch("/activities/task/:activityId/:status", ActivityController.finishTaskActivity);
// router.put("/tasks/favorite", () => res.send("must be implemented"))

router.post("/user/sync", authMiddleware, UserController.syncUser);

// router.get("/user/all", UserController.getUserInfo);

// -- PAGES --
router.get("/pages/home", PageController.getHomePage);
router.get("/pages/user", authMiddleware, PageController.getProfilePage);
// router.get("/pages/communities", PageController.getCommunitiesPage);
router.get("/pages/tasks", (req, res) => res.send("must be implemented"));
router.get("/pages/shop", requireFeature("shop"), (req, res) => res.send("must be implemented"));
router.get("/pages/trophies", requireFeature("trophies"), (req, res) => res.send("must be implemented"));
router.get("/pages/customizables", requireFeature("customizables"), (req, res) => res.send("must be implemented"));
router.get("/pages/settings", (req, res) => res.send("must be implemented"));

router.get("/notifications", requireFeature("notifications"), NotificationController.getNotifications);

router.get("/bootstrap", EventController.getBootstrap);

// Sichert alle Community-Routen ab, auch zukünftige.
router.use("/communities", requireFeature("communities"));
router.get("/communities/rails", CommunityController.getPaginatedCommunityRails);
router.get("/communities/categories", CommunityController.getCommunityCategories);
router.get("/communities/detail/:id", CommunityController.getOneCommunity);

// router.get("/user-tasks/active", UserTasksController.getUsersActiveTasks);
// router.get("/user-tasks/history", UserTasksController.getUsersTaskHistory);
// router.post("/user-tasks/start", (req, res) => res.send("must be implemented"));
// router.put("/user-tasks/:id/complete", (req, res) => res.send("must be implemented"));

// router.get("/trophies", (req, res) => res.send("must be implemented"));
// router.post("/trophies/:id/claim", (req, res) => res.send("must be implemented"));

// router.post("/communities/create", (req, res) => res.send("must be implemented"));
// router.post("/communities/:id/join", (req, res) => res.send("must be implemented"));
// router.put("/communities/:id/leave", (req, res) => res.send("must be implemented"));
// router.put("/communities/:id/upgrade", (req, res) => res.send("must be implemented"));

// router.get("/events/active", (req, res) => res.send("must be implemented"));

// router.get("/notifications", (req, res) => res.send("must be implemented"));

// router.get("/posts", (req, res) => res.send("must be implemented")); // return soll der public feed / community feed sein
// router.get("/implement", (req,res) => res.send("must be implemented"))

export default router;
