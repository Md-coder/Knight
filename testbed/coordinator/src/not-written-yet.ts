import { log } from "./log.ts";

/** Marks code that is still to be written. */
export class NotWrittenYet extends Error {}

/** Starts a part of the service, or carries on without it if it is not written yet. */
export async function startIfWritten<T>(start: () => Promise<T>): Promise<T | undefined> {
  try {
    return await start();
  } catch (error) {
    if (!(error instanceof NotWrittenYet)) throw error;
    log.warn(`${error.message} is not written yet, starting without it`);
    return undefined;
  }
}
