import { Router } from "express";
import { publicContactSupport } from "./contact.controller.js";
import { apiLimiter } from "../../middleware/rate-limiter.js";

export const contactRouter = Router();

contactRouter.post("/", apiLimiter, publicContactSupport);
