const KEY = 'ponpon-asobi:settings';

export interface Settings {
  sound: boolean;
  voice: boolean;
  /** 遊んだ記録を端末に残す。 */
  record: boolean;
}

const defaults: Settings = { sound: true, voice: true, record: true };

function load(): Settings {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (typeof saved !== 'object' || saved === null) return { ...defaults };
    const { sound, voice, record } = saved as Partial<Record<keyof Settings, unknown>>;
    return {
      sound: typeof sound === 'boolean' ? sound : defaults.sound,
      voice: typeof voice === 'boolean' ? voice : defaults.voice,
      record: typeof record === 'boolean' ? record : defaults.record,
    };
  } catch {
    return { ...defaults };
  }
}

export const settings: Settings = load();

export function changeSetting(key: keyof Settings, value: boolean): void {
  settings[key] = value;
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // 保存できない環境でも、起動中の設定としては有効にする。
  }
}
