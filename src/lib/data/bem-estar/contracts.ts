import type {
  CreateMoodEntryInput,
  ContextId,
  HistoryFilters,
  MoodEntry,
  PeriodPreferences,
  Result,
} from "@/features/bem-estar/types";
export interface WellbeingRepository {
  getContexts(): Promise<Result<{ id: ContextId; label: string }[]>>;
  listEntries(filters?: HistoryFilters): Promise<Result<MoodEntry[]>>;
  getEntry(id: string): Promise<Result<MoodEntry>>;
  createEntry(input: CreateMoodEntryInput): Promise<Result<MoodEntry>>;
  deleteEntry(id: string): Promise<Result<null>>;
  getPreferences(): Promise<Result<PeriodPreferences>>;
  savePreferences(
    preferences: PeriodPreferences,
  ): Promise<Result<PeriodPreferences>>;
}
