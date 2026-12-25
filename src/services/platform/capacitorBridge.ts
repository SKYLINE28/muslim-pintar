import type {
  NotificationSchedulePayload,
  PlatformStorageAdapter,
} from '../storage/types';

interface CapacitorPluginRegistry {
  CapacitorSQLite?: {
    createConnection?: (opts: Record<string, unknown>) => Promise<void>;
    open?: (opts: Record<string, unknown>) => Promise<void>;
    execute?: (opts: Record<string, unknown>) => Promise<{ changes?: { changes?: number; lastId?: number } }>;
    query?: (opts: Record<string, unknown>) => Promise<{ values?: unknown[] }>;
    closeConnection?: (opts: Record<string, unknown>) => Promise<void>;
  };
  Filesystem?: {
    readFile?: (opts: { path: string; directory?: string; encoding?: string }) => Promise<{ data: string }>;
    writeFile?: (opts: { path: string; data: string; directory?: string; encoding?: string; recursive?: boolean }) => Promise<void>;
    deleteFile?: (opts: { path: string; directory?: string }) => Promise<void>;
  };
  LocalNotifications?: {
    requestPermissions?: () => Promise<{ display: 'granted' | 'denied' | 'prompt' }>;
    schedule?: (opts: { notifications: Array<Record<string, unknown>> }) => Promise<void>;
    cancel?: (opts: { notifications: Array<{ id: number }> }) => Promise<void>;
    getPending?: () => Promise<{ notifications: Array<{ id: number; title?: string }> }>;
  };
  Haptics?: {
    impact?: (opts: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void>;
  };
}

interface CapacitorGlobal {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => 'android' | 'ios' | 'web';
    Plugins?: CapacitorPluginRegistry;
  };
}

export class CapacitorUnavailableError extends Error {
  constructor(operation: string) {
    super(`Capacitor native plugin unavailable for operation: ${operation}`);
    this.name = 'CapacitorUnavailableError';
  }
}

function getCapacitor() {
  if (typeof window === 'undefined') return null;
  return (window as unknown as CapacitorGlobal).Capacitor ?? null;
}

export function isCapacitorRuntime(): boolean {
  const cap = getCapacitor();
  return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
}

export function getCapacitorPlatform(): 'android' | 'ios' | 'web' {
  const cap = getCapacitor();
  if (!cap || typeof cap.getPlatform !== 'function') return 'web';
  const platform = cap.getPlatform();
  return platform === 'android' || platform === 'ios' ? platform : 'web';
}

export const capacitorSqlite = {
  async open(dbName = 'muslim_pintar'): Promise<boolean> {
    const plugin = getCapacitor()?.Plugins?.CapacitorSQLite;
    if (!isCapacitorRuntime() || !plugin?.createConnection || !plugin?.open) return false;
    await plugin.createConnection({ database: dbName, version: 1, encrypted: false, mode: 'no-encryption' });
    await plugin.open({ database: dbName });
    return true;
  },
  async execute(
    dbName: string,
    statement: string,
  ): Promise<{ rowsAffected: number; lastInsertId?: number }> {
    const plugin = getCapacitor()?.Plugins?.CapacitorSQLite;
    if (!plugin?.execute) throw new CapacitorUnavailableError('CapacitorSQLite.execute');
    const res = await plugin.execute({ database: dbName, statements: statement });
    return {
      rowsAffected: res.changes?.changes ?? 0,
      lastInsertId: res.changes?.lastId,
    };
  },
  async select<T = Record<string, unknown>>(
    dbName: string,
    statement: string,
    values: unknown[] = [],
  ): Promise<T[]> {
    const plugin = getCapacitor()?.Plugins?.CapacitorSQLite;
    if (!plugin?.query) throw new CapacitorUnavailableError('CapacitorSQLite.query');
    const res = await plugin.query({ database: dbName, statement, values });
    return (res.values ?? []) as T[];
  },
  async close(dbName = 'muslim_pintar'): Promise<boolean> {
    const plugin = getCapacitor()?.Plugins?.CapacitorSQLite;
    if (!plugin?.closeConnection) return false;
    await plugin.closeConnection({ database: dbName });
    return true;
  },
};

export const capacitorFs = {
  async readTextFile(path: string): Promise<string> {
    const plugin = getCapacitor()?.Plugins?.Filesystem;
    if (!plugin?.readFile) throw new CapacitorUnavailableError('Filesystem.readFile');
    const res = await plugin.readFile({ path, directory: 'DATA', encoding: 'utf8' });
    return res.data;
  },
  async writeTextFile(path: string, data: string): Promise<void> {
    const plugin = getCapacitor()?.Plugins?.Filesystem;
    if (!plugin?.writeFile) throw new CapacitorUnavailableError('Filesystem.writeFile');
    await plugin.writeFile({ path, data, directory: 'DATA', encoding: 'utf8', recursive: true });
  },
  async removeFile(path: string): Promise<void> {
    const plugin = getCapacitor()?.Plugins?.Filesystem;
    if (!plugin?.deleteFile) throw new CapacitorUnavailableError('Filesystem.deleteFile');
    await plugin.deleteFile({ path, directory: 'DATA' });
  },
};

export const capacitorNotifications = {
  async requestPermission(): Promise<'granted' | 'denied' | 'default'> {
    const plugin = getCapacitor()?.Plugins?.LocalNotifications;
    if (!isCapacitorRuntime() || !plugin?.requestPermissions) return 'default';
    const res = await plugin.requestPermissions();
    if (res.display === 'granted') return 'granted';
    if (res.display === 'denied') return 'denied';
    return 'default';
  },
  async schedule(payload: NotificationSchedulePayload): Promise<boolean> {
    return this.scheduleBatch([payload]);
  },
  async scheduleBatch(payloads: NotificationSchedulePayload[]): Promise<boolean> {
    const plugin = getCapacitor()?.Plugins?.LocalNotifications;
    if (!isCapacitorRuntime() || !plugin?.schedule) return false;
    await plugin.schedule({
      notifications: payloads.map((p) => ({
        id: p.id,
        title: p.title,
        body: p.body,
        schedule: { at: new Date(p.atIso) },
        sound: p.soundId,
        channelId: p.channelId ?? 'prayer-alerts',
        extra: p.extra,
      })),
    });
    return true;
  },
  async cancel(id: number): Promise<boolean> {
    const plugin = getCapacitor()?.Plugins?.LocalNotifications;
    if (!isCapacitorRuntime() || !plugin?.cancel) return false;
    await plugin.cancel({ notifications: [{ id }] });
    return true;
  },
  async cancelAll(): Promise<boolean> {
    const plugin = getCapacitor()?.Plugins?.LocalNotifications;
    if (!isCapacitorRuntime() || !plugin?.getPending || !plugin?.cancel) return false;
    const pending = await plugin.getPending();
    if (pending.notifications.length === 0) return true;
    await plugin.cancel({
      notifications: pending.notifications.map((n) => ({ id: n.id })),
    });
    return true;
  },
  async listPending(): Promise<Array<{ id: number; title?: string }>> {
    const plugin = getCapacitor()?.Plugins?.LocalNotifications;
    if (!isCapacitorRuntime() || !plugin?.getPending) return [];
    const pending = await plugin.getPending();
    return pending.notifications;
  },
};

export const capacitorHaptics = {
  async impact(style: 'LIGHT' | 'MEDIUM' | 'HEAVY' = 'LIGHT'): Promise<boolean> {
    const plugin = getCapacitor()?.Plugins?.Haptics;
    if (!isCapacitorRuntime() || !plugin?.impact) return false;
    await plugin.impact({ style });
    return true;
  },
};

export const capacitorTray = {
  async setCountdownText(_text: string): Promise<boolean> {
    return false;
  },
  async setTooltip(_tooltip: string): Promise<boolean> {
    return false;
  },
  async setVisible(_visible: boolean): Promise<boolean> {
    return false;
  },
};

export const capacitorAutostart = {
  async isEnabled(): Promise<boolean> {
    return false;
  },
  async enable(): Promise<boolean> {
    return false;
  },
  async disable(): Promise<boolean> {
    return false;
  },
};

export function createCapacitorStorageAdapter(namespace = 'kv'): PlatformStorageAdapter {
  const pathFor = (key: string) => `${namespace}/${encodeURIComponent(key)}.json`;
  const indexPath = `${namespace}/_keys.json`;

  async function readKeys(): Promise<string[]> {
    try {
      const raw = await capacitorFs.readTextFile(indexPath);
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }

  async function writeKeys(keys: string[]): Promise<void> {
    await capacitorFs.writeTextFile(indexPath, JSON.stringify(keys));
  }

  return {
    runtime: 'capacitor',
    async getItem(key: string): Promise<string | null> {
      try {
        return await capacitorFs.readTextFile(pathFor(key));
      } catch {
        return null;
      }
    },
    async setItem(key: string, value: string): Promise<void> {
      await capacitorFs.writeTextFile(pathFor(key), value);
      const keys = await readKeys();
      if (!keys.includes(key)) {
        keys.push(key);
        await writeKeys(keys);
      }
    },
    async removeItem(key: string): Promise<void> {
      try {
        await capacitorFs.removeFile(pathFor(key));
      } catch {
        // Ignore missing key
      }
      const keys = await readKeys();
      const next = keys.filter((k) => k !== key);
      if (next.length !== keys.length) {
        await writeKeys(next);
      }
    },
    async keys(): Promise<string[]> {
      return readKeys();
    },
    async clear(): Promise<void> {
      const keys = await readKeys();
      for (const key of keys) {
        try {
          await capacitorFs.removeFile(pathFor(key));
        } catch {
          // Ignore missing key
        }
      }
      await writeKeys([]);
    },
  };
}
