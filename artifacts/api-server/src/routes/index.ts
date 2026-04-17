import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import storesRouter from "./stores";
import categoriesRouter from "./categories";
import productsRouter from "./products";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(storesRouter);
router.use(categoriesRouter);
router.use(productsRouter);
router.use(analyticsRouter);

export default router;
