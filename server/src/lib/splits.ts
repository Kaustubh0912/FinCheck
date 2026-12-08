import type { NextFunction, Response } from "express";
import mongoose from "mongoose";
import { Account, Category, Split, Transaction } from "../db";
import { hasSufficientBalance } from "./balances";
import { toMinor } from "./validate";

export interface SplitQuery {
  userId?: string;
  settled?: boolean;
  createdAt?: { $gte?: Date; $lte?: Date };
}

export function buildSplitQuery(
  userId: string | undefined,
  queryParams: Record<string, unknown>
): { query: SplitQuery; limit: number; skip: number } {
  const query: SplitQuery = { userId };
  if (queryParams.settled === "true") query.settled = true;
  if (queryParams.settled === "false") query.settled = false;
  if (queryParams.from || queryParams.to) {
    query.createdAt = {};
    if (queryParams.from) query.createdAt.$gte = new Date(String(queryParams.from));
    if (queryParams.to) query.createdAt.$lte = new Date(String(queryParams.to));
  }

  const limit = queryParams.limit ? Math.min(Number(queryParams.limit), 1000) : 1000;
  const skip = queryParams.skip ? Number(queryParams.skip) : 0;
  return { query, limit, skip };
}

export async function createSplitInSession(
  userId: string,
  input: {
    totalAmount: number;
    myShare: number;
    fromAccountId: string;
    categoryId?: string | null;
    note?: string;
    date?: Date;
    excludeFromBudget?: boolean;
  },
  session: mongoose.ClientSession
): Promise<mongoose.Document> {
  const { totalAmount, myShare, fromAccountId, categoryId, note, date, excludeFromBudget } = input;

  if (fromAccountId && !mongoose.Types.ObjectId.isValid(fromAccountId)) {
    throw new Error("400:Invalid fromAccountId.");
  }
  if (categoryId && !mongoose.Types.ObjectId.isValid(categoryId)) {
    throw new Error("400:Invalid categoryId.");
  }

  const acc = await Account.findOne({ _id: fromAccountId, userId }).session(session);
  if (!acc) throw new Error("400:Unknown account.");

  if (categoryId) {
    const cat = await Category.findOne({ _id: categoryId, userId }).session(session);
    if (!cat) throw new Error("400:Unknown category.");
  }

  const ok = await hasSufficientBalance(fromAccountId, toMinor(totalAmount), session);
  if (!ok) throw new Error("400:Insufficient balance in source account");

  const txnArr = await Transaction.create(
    [
      {
        userId,
        type: "expense",
        amount: toMinor(totalAmount),
        fromAccountId,
        categoryId: categoryId || null,
        note: note || "",
        date: date || new Date(),
        excludeFromBudget: excludeFromBudget ?? false,
      },
    ],
    { session }
  );
  const txn = txnArr[0];

  const splitArr = await Split.create(
    [
      {
        userId,
        transactionId: txn._id,
        totalAmount: toMinor(totalAmount),
        myShare: toMinor(myShare),
        splitNote: note || "",
        settled: totalAmount === myShare,
        settledAmount: 0,
      },
    ],
    { session }
  );
  return splitArr[0];
}

export async function repaySplitInSession(
  userId: string,
  splitId: string,
  input: { amount: number; toAccountId: string },
  session: mongoose.ClientSession
): Promise<mongoose.Document> {
  const { amount, toAccountId } = input;
  const minorAmount = toMinor(amount);

  const split = await Split.findOne({ _id: splitId, userId }).session(session);
  if (!split) throw new Error("404:Split not found");

  if (!mongoose.Types.ObjectId.isValid(toAccountId)) {
    throw new Error("400:Invalid toAccountId");
  }

  const account = await Account.findOne({ _id: toAccountId, userId }).session(session);
  if (!account) throw new Error("400:Account not found.");

  const targetToSettle = split.totalAmount - split.myShare;
  const remainingOwed = targetToSettle - split.settledAmount;

  if (remainingOwed <= 0) {
    throw new Error("400:This split is already fully settled.");
  }

  const cappedAmount = Math.min(minorAmount, remainingOwed);

  await Transaction.create(
    [
      {
        userId,
        type: "reimbursement",
        amount: cappedAmount,
        toAccountId,
        note: `Repayment for: ${split.splitNote || "Split"}`,
        date: new Date(),
      },
    ],
    { session }
  );

  const newSettledAmount = split.settledAmount + cappedAmount;
  split.settledAmount = newSettledAmount;
  if (newSettledAmount >= targetToSettle) {
    split.settled = true;
  }
  await split.save({ session });
  return split;
}

export function handleSplitRouteError(err: unknown, res: Response, next: NextFunction) {
  const message = (err as Error).message;
  if (message?.startsWith("400:")) {
    res.status(400).json({ error: message.substring(4) });
  } else if (message?.startsWith("404:")) {
    res.status(404).json({ error: message.substring(4) });
  } else {
    next(err);
  }
}
