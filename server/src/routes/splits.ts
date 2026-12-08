import { Router } from "express";
import mongoose from "mongoose";
import { Split } from "../db";
import { requireAuth, type AuthedRequest } from "../auth/middleware";
import { createSplitSchema, repaySplitSchema } from "../lib/validate";
import {
  buildSplitQuery,
  createSplitInSession,
  repaySplitInSession,
} from "../lib/splits";
import { handleSessionRouteError } from "../lib/route-errors";

export const splitsRouter = Router();
splitsRouter.use(requireAuth);

splitsRouter.get("/", async (req: AuthedRequest, res, next) => {
  try {
    const { query, limit, skip } = buildSplitQuery(req.userId, req.query);

    const splits = await Split.find(query)
      .populate("transaction")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json(splits);
  } catch (err) {
    next(err);
  }
});

splitsRouter.post("/", async (req: AuthedRequest, res, next) => {
  try {
    const parsed = createSplitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    }

    if (parsed.data.myShare > parsed.data.totalAmount) {
      return res.status(400).json({ error: "My share cannot be greater than the total amount." });
    }

    const session = await mongoose.startSession();
    let split: mongoose.Document | null = null;

    try {
      await session.withTransaction(async () => {
        split = await createSplitInSession(req.userId!, parsed.data, session);
      });
    } finally {
      await session.endSession();
    }

    res.status(201).json(split);
  } catch (err: unknown) {
    handleSessionRouteError(err, res, next);
  }
});

splitsRouter.post("/:id/repay", async (req: AuthedRequest, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Invalid split ID" });
    }

    const parsed = repaySplitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    }

    const session = await mongoose.startSession();
    let splitResult: mongoose.Document | null = null;

    try {
      await session.withTransaction(async () => {
        splitResult = await repaySplitInSession(req.userId!, req.params.id, parsed.data, session);
      });
    } finally {
      await session.endSession();
    }

    res.json(splitResult);
  } catch (err: unknown) {
    handleSessionRouteError(err, res, next);
  }
});
