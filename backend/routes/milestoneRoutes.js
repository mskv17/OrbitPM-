import express from "express";
import {
  createMilestone,
  deleteMilestone,
  getMilestoneById,
  getMilestones,
  updateMilestone,
} from "../controllers/milestoneController.js";

const milestoneRoutes = express.Router();

milestoneRoutes.post("/", createMilestone);
milestoneRoutes.get("/", getMilestones);
milestoneRoutes.get("/:id", getMilestoneById);
milestoneRoutes.patch("/:id", updateMilestone);
milestoneRoutes.delete("/:id", deleteMilestone);

export default milestoneRoutes;
