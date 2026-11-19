import type { ContextId } from "./types";
import { CONTEXTS } from "@/lib/bem-estar/catalog";
export { MOODS, STRESS, CONTEXTS, PERIODS, DEFAULT_PREFERENCES } from "@/lib/bem-estar/catalog";
export { NAVIGATION, DISCLAIMER } from "./presentation";
export const contextLabel = (id: ContextId) =>
  CONTEXTS.find((c) => c.id === id)?.label ?? id;
