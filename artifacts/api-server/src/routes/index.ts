import { Router, type IRouter } from "express";
import healthRouter from "./health";
import pedidosRouter from "./pedidos";

const router: IRouter = Router();

router.use(healthRouter);
router.use(pedidosRouter);

export default router;
