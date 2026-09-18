import { Router } from "express";
import * as controller from "../controller/email.controller.js";
import templateRoutes from "./email-template.route.js";
const router = Router();
router.use("/templates", templateRoutes); router.post("/", controller.create); router.get("/", controller.list); router.get("/:id", controller.get); router.put("/:id", controller.update); router.delete("/:id", controller.remove);
export default router;
