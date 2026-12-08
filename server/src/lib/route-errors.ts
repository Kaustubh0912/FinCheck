import type { NextFunction, Response } from "express";

export function handleSessionRouteError(err: unknown, res: Response, next: NextFunction) {
  const message = (err as Error).message;
  if (message?.startsWith("400:")) {
    res.status(400).json({ error: message.substring(4) });
  } else if (message?.startsWith("404:")) {
    res.status(404).json({ error: message.substring(4) });
  } else {
    next(err);
  }
}
