import { Router } from "express";
import { AgendamentosController } from "../controllers/agendamentos.controller";

const router = Router();
const controller = new AgendamentosController();

router.post("/", controller.criar.bind(controller));
router.get("/", controller.listar.bind(controller));

export { router as agendamentosRouter };
