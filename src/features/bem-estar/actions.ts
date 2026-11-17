"use server";

import { redirect } from "next/navigation";
import { createRecord, deleteRecord, publicError, savePreferences } from "@/lib/bem-estar/service";
import type { Result } from "./types";
async function mutate<T>(work: () => Promise<T>): Promise<Result<T>> {
  try {
    const data = await work();
    return {
      ok: true,
      data
    };
  } catch (error) {
    const e = publicError(error);
    return {
      ok: false,
      error: {
        code: e.status === 400 ? "invalid" : e.status === 404 ? "not-found" : "storage",
        message: e.error
      }
    };
  }
}
export async function createEntryAction(input: unknown) {
  return mutate(async () => (await createRecord(input)).view);
}
export async function deleteEntryAction(id: string, historyQuery: string) {
  const result = await mutate(async () => {
    await deleteRecord(id);
    return null;
  });
  if (result.ok) {
    const query = new URLSearchParams(historyQuery);
    query.set("deleted", "1");
    redirect(`/bem-estar/historico?${query}`);
  }
  return result;
}
export async function savePreferencesAction(periods: unknown) {
  return mutate(() => savePreferences(periods));
}
