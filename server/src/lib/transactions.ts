import type { NextFunction, Response } from "express";
import mongoose from "mongoose";
import { Account, Category, Transaction } from "../db";

export interface TransactionWhere {
  userId?: string;
  type?: string;
  categoryId?: string;
  $or?: Array<{ fromAccountId: string } | { toAccountId: string }>;
  note?: { $regex: string; $options: string };
  amount?: { $gte?: number; $lte?: number };
  date?: { $gte?: Date; $lte?: Date };
}

export type TransactionQueryResult =
  | {
      where: TransactionWhere;
      take: number;
      skipCount: number;
      error?: undefined;
    }
  | {
      error: string;
    };

export function buildTransactionQuery(
  userId: string | undefined,
  query: Record<string, string | undefined>
): TransactionQueryResult {
  const { from, to, accountId, type, categoryId, q, amountMin, amountMax, limit, skip } = query;
  const where: TransactionWhere = { userId };

  if (type && ["income", "expense", "transfer", "saving", "reimbursement"].includes(type)) {
    where.type = type;
  }
  if (categoryId) {
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return { error: "Invalid category ID" };
    }
    where.categoryId = categoryId;
  }
  if (accountId) {
    if (!mongoose.Types.ObjectId.isValid(accountId)) {
      return { error: "Invalid account ID" };
    }
    where.$or = [{ fromAccountId: accountId }, { toAccountId: accountId }];
  }
  if (q && typeof q === "string" && q.trim()) {
    const sanitized = q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    where.note = { $regex: sanitized, $options: "i" };
  }
  if (amountMin !== undefined || amountMax !== undefined) {
    where.amount = {};
    if (amountMin !== undefined && amountMin !== "" && !isNaN(Number(amountMin))) {
      where.amount.$gte = Number(amountMin);
    }
    if (amountMax !== undefined && amountMax !== "" && !isNaN(Number(amountMax))) {
      where.amount.$lte = Number(amountMax);
    }
    if (Object.keys(where.amount).length === 0) {
      delete where.amount;
    }
  }
  if (from || to) {
    where.date = {};
    if (from) {
      if (isNaN(Date.parse(from))) return { error: "Invalid from date" };
      where.date.$gte = new Date(from);
    }
    if (to) {
      if (isNaN(Date.parse(to))) return { error: "Invalid to date" };
      where.date.$lte = new Date(to);
    }
  }

  const take = limit ? Math.min(Number(limit), 1000) : 1000;
  const skipCount = skip ? Number(skip) : 0;
  return { where, take, skipCount };
}

/** Verify that every referenced account/category belongs to the requesting user. */
export async function assertTransactionOwnership(
  userId: string,
  ids: { fromAccountId?: string | null; toAccountId?: string | null; categoryId?: string | null },
  session?: mongoose.ClientSession
): Promise<string | null> {
  const accountIds = [ids.fromAccountId, ids.toAccountId].filter(Boolean) as string[];
  if (accountIds.length) {
    const count = await Account.countDocuments({ userId, _id: { $in: accountIds } }).session(session || null);
    if (count !== new Set(accountIds).size) return "Unknown account.";
  }
  if (ids.categoryId) {
    const cat = await Category.findOne({ userId, _id: ids.categoryId }).session(session || null);
    if (!cat) return "Unknown category.";
  }
  return null;
}

export async function findPopulatedTransaction(id: unknown) {
  return Transaction.findById(id)
    .populate("fromAccount", "id name icon color")
    .populate("toAccount", "id name icon color")
    .populate("category", "id name icon color kind");
}

export function handleTransactionRouteError(err: unknown, res: Response, next: NextFunction) {
  const message = (err as Error).message;
  if (message?.startsWith("400:")) {
    res.status(400).json({ error: message.substring(4) });
  } else if (message?.startsWith("404:")) {
    res.status(404).json({ error: message.substring(4) });
  } else {
    next(err);
  }
}
