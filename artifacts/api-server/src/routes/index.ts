import { Router, type IRouter } from "express";
import healthRouter from "./health";
import libraryRouter from "./library";
import privatePdfsRouter from "./private-pdfs";

const router: IRouter = Router();

router.use(healthRouter);
router.use(libraryRouter);
router.use(privatePdfsRouter);

export default router;
