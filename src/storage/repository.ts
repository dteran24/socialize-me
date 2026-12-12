import AsyncStorage from '@react-native-async-storage/async-storage';

import { AppStateSnapshot, CURRENT_SCHEMA_VERSION } from '@/types/models';

export const STORAGE_KEY = 'socialize_me:app_state:v1';

export interface StorageRepository {
  load(): Promise<AppStateSnapshot | null>;
  save(snapshot: AppStateSnapshot): Promise<void>;
  clear(): Promise<void>;
}

function isValidSnapshot(value: unknown): value is AppStateSnapshot {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AppStateSnapshot>;
  return (
    typeof candidate.schemaVersion === 'number' &&
    typeof candidate.xp === 'number' &&
    Array.isArray(candidate.completedNodeIds) &&
    candidate.profile !== undefined &&
    candidate.streak !== undefined
  );
}

export class AsyncStorageRepository implements StorageRepository {
  private readonly key: string;

  constructor(key: string = STORAGE_KEY) {
    this.key = key;
  }

  async load(): Promise<AppStateSnapshot | null> {
    try {
      const raw = await AsyncStorage.getItem(this.key);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (!isValidSnapshot(parsed)) return null;
      return {
        ...parsed,
        schemaVersion: CURRENT_SCHEMA_VERSION,
      };
    } catch {
      return null;
    }
  }

  async save(snapshot: AppStateSnapshot): Promise<void> {
    const payload: AppStateSnapshot = {
      ...snapshot,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    };
    await AsyncStorage.setItem(this.key, JSON.stringify(payload));
  }

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(this.key);
  }
}

export class InMemoryStorageRepository implements StorageRepository {
  private data: AppStateSnapshot | null = null;

  async load(): Promise<AppStateSnapshot | null> {
    return this.data ? JSON.parse(JSON.stringify(this.data)) : null;
  }

  async save(snapshot: AppStateSnapshot): Promise<void> {
    this.data = JSON.parse(JSON.stringify(snapshot));
  }

  async clear(): Promise<void> {
    this.data = null;
  }
}

export const defaultStorageRepository: StorageRepository =
  new AsyncStorageRepository();
