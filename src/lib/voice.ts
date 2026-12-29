import { settings } from './settings';

const synth: SpeechSynthesis | undefined = globalThis.speechSynthesis;
let primed = false;

type VoiceInfo = Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'name' | 'default'>;

/** 端末内の日本語音声を優先する。通信なしで読み上げられ、iOS では標準の声が聞き取りやすいため。 */
export function chooseVoice<T extends VoiceInfo>(voices: readonly T[]): T | undefined {
  const score = (voice: T) =>
    (voice.localService ? 4 : 0) +
    (/kyoko|o-ren|nanami|haruka|ayumi/i.test(voice.name) ? 2 : 0) +
    (voice.default ? 1 : 0);
  return voices
    .filter((voice) => /^ja\b/i.test(voice.lang.replace('_', '-')))
    .sort((a, b) => score(b) - score(a))[0];
}

export function hasJapaneseVoice(): boolean {
  return synth !== undefined && chooseVoice(synth.getVoices()) !== undefined;
}

/**
 * iOS は最初の読み上げを利用者の操作の中で始める必要がある。
 * どの操作で許可されるかは OS の版で違うため、実際に話し始めるまで操作のたびに試す。
 */
export function unlockVoice(): void {
  if (primed || !synth) return;
  const silent = new SpeechSynthesisUtterance(' ');
  silent.volume = 0;
  silent.addEventListener('start', () => (primed = true), { once: true });
  synth.speak(silent);
}

function speak(text: string): void {
  if (!synth || !settings.voice) return;
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = chooseVoice(synth.getVoices());
  if (voice) utterance.voice = voice;
  utterance.lang = 'ja-JP';
  utterance.rate = 0.9;
  utterance.pitch = 1.2;
  utterance.addEventListener('start', () => (primed = true), { once: true });
  synth.speak(utterance);
}

/** 読み上げ中の言葉を止めて、すぐに話す。触った物と声を一致させるため。 */
export function say(text: string): void {
  hush();
  speak(text);
}

/** 読み上げ中の言葉が終わってから話す。 */
export function sayNext(text: string): void {
  speak(text);
}

export function hush(): void {
  if (synth?.speaking || synth?.pending) synth.cancel();
}
