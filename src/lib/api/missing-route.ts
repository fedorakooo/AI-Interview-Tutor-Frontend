import { AppError, NETWORK_ERROR } from "./client";

/** The Backend has no such route yet. A missing object has a code of its own, for example QUIZ_NOT_FOUND. */
export function isRouteMissing(error: unknown): boolean {
  return (
    error instanceof AppError &&
    error.status === 404 &&
    (error.errorCode === undefined || error.errorCode === "NOT_FOUND")
  );
}

/** Any answer except a missing route proves that the route exists. Without a network nobody knows. */
export async function hasRoute(request: Promise<unknown>): Promise<boolean> {
  try {
    await request;
    return true;
  } catch (error) {
    if (error instanceof AppError && error.errorCode === NETWORK_ERROR) throw error;
    return !isRouteMissing(error);
  }
}
