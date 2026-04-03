import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import menuRouter from "./menu";
import ordersRouter from "./orders";
import seatsRouter from "./seats";
import inventoryRouter from "./inventory";
import staffRouter from "./staff";
import analyticsRouter from "./analytics";
import rewardsRouter from "./rewards";
import waiterRouter from "./waiter";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(menuRouter);
router.use(ordersRouter);
router.use(seatsRouter);
router.use(inventoryRouter);
router.use(staffRouter);
router.use(analyticsRouter);
router.use(rewardsRouter);
router.use(waiterRouter);

export default router;
