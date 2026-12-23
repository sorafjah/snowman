// ゲーム内の声を chibi-tts（sorafjah/tts の追加の声・Apache-2.0）で作る。
// 使い方: chibi-runtime@0.2 を入れたフォルダで node voice.mjs <ttsリポジトリ> <出力先>（ffmpeg が必要）
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const req = createRequire(process.cwd() + '/');
const imp = p => import(pathToFileURL(process.cwd() + '/node_modules/chibi-runtime/js/' + p));
const { load } = await imp('tts.mjs'), { layer1 } = await imp('layer1.mjs');
const [tts, out] = process.argv.slice(2);
// 読みは手書き（' は アクセントが下がる所、/ は区切り）。chibi-yomi は使わないので外への通信なし
const LINES = {
  omycar: ["オーマイカ'ー！", "オーマイカー！", "yamato"],
  mycar: ["ワタシノ/ク'ルマー！", "わたしのくるまー！", "mio"],
  konaide: ["コッチ/コナ'イデ！", "こっちこないで！", "mio"],
  abunai: ["ウワ'ー/アブナ'イ！", "うわあ、あぶない！", "yamato"],
};
for (const who of ['oneesan']) {
  let reading = null, sentence = '';
  const sp = await load(new Uint8Array(fs.readFileSync(`${tts}/models/chibi-tts-${who}-int4.gguf`)), { reader: { read_layer1: () => layer1(reading, { sentence }) } });
  console.log(who, sp.voices);
  for (const [k, [r, s, who2]] of Object.entries(LINES)) {
    reading = r.replace(/！/g, ""); sentence = s;
    const { audio, sampleRate } = sp.speak(s, { voice: who2, speed: 1.05 });
    fs.writeFileSync('/tmp/v.f32', Buffer.from(audio.buffer));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(sampleRate), '-ac', '1', '-i', '/tmp/v.f32', '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-14:TP=-1.5', '-ar', '32000', '-b:a', '64k', `${out}/${k}.mp3`]);
    console.log(k, (audio.length / sampleRate).toFixed(2), 's');
  }
}
