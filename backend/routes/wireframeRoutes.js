import express from "express";
import {
  createWireframe,
  deleteWireframe,
  getWireframeById,
  getWireframes,
  updateWireframe,
} from "../controllers/wireframeController.js";

const wireframeRoutes = express.Router();

wireframeRoutes.post("/", createWireframe);
wireframeRoutes.get("/", getWireframes);
wireframeRoutes.get("/:id", getWireframeById);
wireframeRoutes.patch("/:id", updateWireframe);
wireframeRoutes.delete("/:id", deleteWireframe);

export default wireframeRoutes;
