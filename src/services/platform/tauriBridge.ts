import type {
  NotificationSchedulePayload,
  PlatformStorageAdapter,
} from '../storage/types';

type TauriInvokeFn = <T = unknown>(
  cmd: string,
  args?: Record<string, unknown>,
) => Promise<T>;

interface TauriGlobal {
  __TAURI_INTERNALS__?: {
    invoke?: TauriInvokeFn;
  };
  __TAURI__?: {
    core?: {
      invoke?: TauriInvokeFn;
    };
    invoke?: TauriInvokeFn;
  };
}

export class TauriUnavailableError extends Error {
  constructor(operation: string) {
    super(`Tauri runtime unavailable for operation: ${operation}`);
    this.name = 'TauriUnavailableError';
  }
}

function getTauriInvoke(): TauriInvokeFn | null {
  if (typeof window === 'undefined') return null;
  const g = window as unknown as TauriGlobal;
  if (typeof g.__TAURI_INTERNALS__?.invoke === 'function') {
    return g.__TAURI_INTERNALS__.invoke;
  }
  if (typeof g.__TAURI__?.core?.invoke === 'function') {
    return g.__TAURI__.core.invoke;
  }
  if (typeof g.__TAURI__?.invoke === 'function') {
    return g.__TAURI__.invoke;
  }
  return null;
}

export function isTauriRuntime(): boolean {
  return getTauriInvoke() !== null;
}

export async function tauriInvoke<T = unknown>(
  cmd: string,
  args?: Record<string, unknown>,
): Promise<T> {
  const invoke = getTauriInvoke();
  if (!invoke) {
    throw new TauriUnavailableError(cmd);
  }
  return invoke<T>(cmd, args);
}

export const tauriSqlite = {
  async open(dbName = 'muslim_pintar.db'): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    await tauriInvoke('plugin:sql|load', { db: `sqlite:${dbName}` });
    return true;
  },
  async execute(
    dbName: string,
    query: string,
    values: unknown[] = [],
  ): Promise<{ rowsAffected: number; lastInsertId?: number }> {
    return tauriInvoke('plugin:sql|execute', {
      db: `sqlite:${dbName}`,
      query,
      values,
    });
  },
  async select<T = Record<string, unknown>>(
    dbName: string,
    query: string,
    values: unknown[] = [],
  ): Promise<T[]> {
    return tauriInvoke<T[]>('plugin:sql|select', {
      db: `sqlite:${dbName}`,
      query,
      values,
    });
  },
  async close(dbName = 'muslim_pintar.db'): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return tauriInvoke<boolean>('plugin:sql|close', { db: `sqlite:${dbName}` });
  },
};

export const tauriFs = {
  async readTextFile(path: string): Promise<string> {
    return tauriInvoke<string>('plugin:fs|read_text_file', { path });
  },
  async writeTextFile(path: string, contents: string): Promise<void> {
    await tauriInvoke('plugin:fs|write_text_file', { path, contents });
  },
  async readBinaryFile(path: string): Promise<Uint8Array> {
    const bytes = await tauriInvoke<number[]>('plugin:fs|read_file', { path });
    return new Uint8Array(bytes);
  },
  async writeBinaryFile(path: string, contents: Uint8Array): Promise<void> {
    await tauriInvoke('plugin:fs|write_file', {
      path,
      contents: Array.from(contents),
    });
  },
  async removeFile(path: string): Promise<void> {
    await tauriInvoke('plugin:fs|remove', { path });
  },
};

export const tauriTray = {
  async setCountdownText(text: string): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    await tauriInvoke('tray_set_countdown', { text });
    return true;
  },
  async setTooltip(tooltip: string): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    await tauriInvoke('tray_set_tooltip', { tooltip });
    return true;
  },
  async setVisible(visible: boolean): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    await tauriInvoke('tray_set_visible', { visible });
    return true;
  },
};

export const tauriAutostart = {
  async isEnabled(): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return tauriInvoke<boolean>('plugin:autostart|is_enabled');
  },
  async enable(): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    await tauriInvoke('plugin:autostart|enable');
    return true;
  },
  async disable(): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    await tauriInvoke('plugin:autostart|disable');
    return true;
  },
};

export const tauriNotifications = {
  async requestPermission(): Promise<'granted' | 'denied' | 'default'> {
    if (!isTauriRuntime()) return 'default';
    return tauriInvoke<'granted' | 'denied' | 'default'>(
      'plugin:notification|request_permission',
    );
  },
  async schedule(payload: NotificationSchedulePayload): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    await tauriInvoke('notification_schedule', { payload });
    return true;
  },
  async cancel(id: number): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    await tauriInvoke('notification_cancel', { id });
    return true;
  },
  async cancelAll(): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    await tauriInvoke('notification_cancel_all');
    return true;
  },
};

export function createTauriStorageAdapter(namespace = 'kv'): PlatformStorageAdapter {
  const pathFor = (key: string) => `${namespace}/${encodeURIComponent(key)}.json`;
  const indexPath = `${namespace}/_keys.json`;

  async function readKeys(): Promise<string[]> {
    try {
      const raw = await tauriFs.readTextFile(indexPath);
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }

  async function writeKeys(keys: string[]): Promise<void> {
    await tauriFs.writeTextFile(indexPath, JSON.stringify(keys));
  }

  return {
    runtime: 'tauri',
    async getItem(key: string): Promise<string | null> {
      try {
        return await tauriFs.readTextFile(pathFor(key));
      } catch {
        return null;
      }
    },
    async setItem(key: string, value: string): Promise<void> {
      await tauriFs.writeTextFile(pathFor(key), value);
      const keys = await readKeys();
      if (!keys.includes(key)) {
        keys.push(key);
        await writeKeys(keys);
      }
    },
    async removeItem(key: string): Promise<void> {
      try {
        await tauriFs.removeFile(pathFor(key));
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
          await tauriFs.removeFile(pathFor(key));
        } catch {
          // Ignore missing key
        }
      }
      await writeKeys([]);
    },
  };
}
