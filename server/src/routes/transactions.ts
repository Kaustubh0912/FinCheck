import { Router } from "express";
import mongoose from "mongoose";
import { Transaction, Split } from "../db";
import { requireAuth, type AuthedRequest } from "../auth/middleware";
import { transactionSchema, transactionUpdateSchema, toMinor } from "../lib/validate";
import { hasSufficientBalance } from "../lib/balances";
import {
  assertTransactionOwnership,
  buildTransactionQuery,
  findPopulatedTransaction,
} from "../lib/transactions";
import { handleSessionRouteError } from "../lib/route-errors";

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);

transactionsRouter.get("/", async (req: AuthedRequest, res, next) => {
  try {
    const built = buildTransactionQuery(req.userId, req.query as Record<string, string>);
    if ("error" in built && built.error) {
      return res.status(400).json({ error: built.error });
    }
    const { where, take, skipCount } = built as Exclude<typeof built, { error: string }>;

    const [total, transactions] = await Promise.all([
      Transaction.countDocuments(where),
      Transaction.find(where)
        .sort({ date: -1, createdAt: -1 })
        .skip(skipCount)
        .limit(take)
        .populate("fromAccount", "id name icon color")
        .populate("toAccount", "id name icon color")
        .populate("category", "id name icon color kind"),
    ]);

    res.setHeader("X-Total-Count", total.toString());
    res.setHeader("Access-Control-Expose-Headers", "X-Total-Count");
    res.json(transactions);
  } catch (err) {
    next(err);
  }
});

transactionsRouter.post("/", async (req: AuthedRequest, res, next) => {
  try {
    const parsed = transactionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    }
    const d = parsed.data;

    const requiresFrom = ["expense", "transfer", "saving"].includes(d.type);
    const requiresTo = ["income", "transfer", "saving", "reimbursement"].includes(d.type);

    const fromAccountId = requiresFrom ? (d.fromAccountId ?? null) : null;
    const toAccountId = requiresTo ? (d.toAccountId ?? null) : null;
    const categoryId = ["income", "expense"].includes(d.type) ? (d.categoryId ?? null) : null;

    const session = await mongoose.startSession();
    let transaction: mongoose.Document | null = null;

    try {
      await session.withTransaction(async () => {
        const ownErr = await assertTransactionOwnership(req.userId!, d, session);
        if (ownErr) {
          throw new Error(`400:${ownErr}`);
        }

        if (requiresFrom && fromAccountId) {
          const ok = await hasSufficientBalance(fromAccountId, toMinor(d.amount), session);
          if (!ok) {
            throw new Error(`400:Insufficient balance in source account`);
          }
        }

        const created = await Transaction.create(
          [
            {
              userId: req.userId,
              type: d.type,
              amount: toMinor(d.amount),
              date: d.date ?? new Date(),
              note: d.note ?? "",
              fromAccountId,
              toAccountId,
              categoryId,
              excludeFromBudget: d.excludeFromBudget ?? false,
            },
          ],
          { session }
        );

        transaction = created[0];
      });
    } finally {
      await session.endSession();
    }

    const populated = await findPopulatedTransaction(transaction!._id);
    res.status(201).json(populated);
  } catch (err: unknown) {
    handleSessionRouteError(err, res, next);
  }
});

transactionsRouter.patch("/:id", async (req: AuthedRequest, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Invalid transaction ID" });
    }

    const parsed = transactionUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    }
    const d = parsed.data;

    const session = await mongoose.startSession();
    let transaction: mongoose.Document | null = null;

    try {
      await session.withTransaction(async () => {
        const owned = await Transaction.findOne({ _id: req.params.id, userId: req.userId }).session(session);
        if (!owned) {
          throw new Error("404:Transaction not found");
        }

        const newType = d.type ?? owned.type;
        const newAmount = d.amount !== undefined ? toMinor(d.amount) : owned.amount;

        const requiresFrom = ["expense", "transfer", "saving"].includes(newType);
        const requiresTo = ["income", "transfer", "saving", "reimbursement"].includes(newType);

        let fromAccountId = owned.fromAccountId;
        if (d.fromAccountId !== undefined) {
          fromAccountId = requiresFrom ? (d.fromAccountId ?? null) : null;
        } else if (!requiresFrom) {
          fromAccountId = null;
        }

        let toAccountId = owned.toAccountId;
        if (d.toAccountId !== undefined) {
          toAccountId = requiresTo ? (d.toAccountId ?? null) : null;
        } else if (!requiresTo) {
          toAccountId = null;
        }

        let categoryId = owned.categoryId;
        if (d.categoryId !== undefined) {
          categoryId = ["income", "expense"].includes(newType) ? (d.categoryId ?? null) : null;
        } else if (!["income", "expense"].includes(newType)) {
          categoryId = null;
        }

        const ownErr = await assertTransactionOwnership(
          req.userId!,
          { fromAccountId, toAccountId, categoryId },
          session
        );
        if (ownErr) {
          throw new Error(`400:${ownErr}`);
        }

        if (requiresFrom && fromAccountId) {
          const ok = await hasSufficientBalance(fromAccountId, newAmount, session, req.params.id);
          if (!ok) {
            throw new Error(`400:Insufficient balance in source account`);
          }
        }

        owned.type = newType;
        owned.amount = newAmount;
        if (d.date !== undefined) owned.date = d.date;
        if (d.note !== undefined) owned.note = d.note ?? "";
        owned.fromAccountId = fromAccountId;
        owned.toAccountId = toAccountId;
        owned.categoryId = categoryId;
        if (d.excludeFromBudget !== undefined) owned.excludeFromBudget = d.excludeFromBudget ?? false;

        await owned.save({ session });
        transaction = owned;
      });
    } finally {
      await session.endSession();
    }

    const populated = await findPopulatedTransaction(transaction!._id);
    res.json(populated);
  } catch (err: unknown) {
    handleSessionRouteError(err, res, next);
  }
});

transactionsRouter.delete("/:id", async (req: AuthedRequest, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Invalid transaction ID" });
    }

    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const owned = await Transaction.findOne({ _id: req.params.id, userId: req.userId }).session(session);
        if (!owned) {
          throw new Error("404:Transaction not found");
        }
        await Split.deleteMany({ transactionId: req.params.id }).session(session);
        await Transaction.findByIdAndDelete(req.params.id).session(session);
      });
    } finally {
      await session.endSession();
    }

    res.status(204).end();
  } catch (err: unknown) {
    handleSessionRouteError(err, res, next);
  }
});
