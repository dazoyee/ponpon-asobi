import { describe, expect, it } from 'vitest';
import { chooseVoice } from '../../src/lib/voice';

const voice = (name: string, lang: string, localService = true) => ({ name, lang, localService, default: false });

describe('chooseVoice', () => {
  it('日本語の音声がなければ何も選ばない', () => {
    expect(chooseVoice([voice('Samantha', 'en-US'), voice('Jamaican', 'jam-JM')])).toBeUndefined();
  });

  it('iOS では標準の Kyoko を優先する', () => {
    const voices = [voice('Eddy', 'ja-JP'), voice('Kyoko', 'ja-JP'), voice('Samantha', 'en-US')];
    expect(chooseVoice(voices)?.name).toBe('Kyoko');
  });

  it('通信が必要な音声より端末内の音声を優先する', () => {
    const voices = [voice('Google 日本語', 'ja-JP', false), voice('Local', 'ja_JP')];
    expect(chooseVoice(voices)?.name).toBe('Local');
  });
});
