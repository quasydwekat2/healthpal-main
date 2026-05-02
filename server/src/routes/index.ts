import { Router } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import appointmentsRouter from "./appointments";
import messagesRouter from "./messages";
import sponsorshipsRouter from "./sponsorships";
import inventoryRouter from "./inventory";
import educationRouter from "./education";
import mentalRouter from "./mental";
import ngosRouter from "./ngos";

const router = Router();

router.get("/", (req, res) => {
  res.send("HealthPal API (TypeScript) is running...");
});

router.use("/health", healthRouter);
router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/appointments", appointmentsRouter);
router.use("/messages", messagesRouter);
router.use("/sponsorships", sponsorshipsRouter);
router.use("/inventory", inventoryRouter);
router.use("/education", educationRouter);
router.use("/mental", mentalRouter);
router.use("/ngos", ngosRouter);

export default router;
