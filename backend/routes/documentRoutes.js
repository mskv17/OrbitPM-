import express from "express";
import {
  createDocument,
  deleteDocument,
  getDocumentById,
  getDocuments,
  updateDocument,
} from "../controllers/documentController.js";

const documentRoutes = express.Router();

documentRoutes.post("/", createDocument);
documentRoutes.get("/", getDocuments);
documentRoutes.get("/:id", getDocumentById);
documentRoutes.patch("/:id", updateDocument);
documentRoutes.delete("/:id", deleteDocument);

export default documentRoutes;
