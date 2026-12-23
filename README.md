# 雪玉ゴロゴロ大冒険

小さな雪玉を転がして、庭→町→山→町まるごと。さいごは大きなゆきだるまになる3Dゲーム（指1本・約3分）。

あそぶ: https://sorafjah.github.io/snowman/

- `js/cfg.js` … 調整値（CFG）と、ものの大きさ
- `js/world.js` / `js/sim.js` … 地形・配置と、遊びの中身（node だけでも動く）
- `js/models.js` / `js/shade.js` / `js/audio.js` / `js/main.js` … 見た目・音・画面

## 声

`voice/*.mp3` は [chibi-tts](https://github.com/simulacra-inc/chibi-tts)（Copyright 2026 Sakasegawa / simulacra-inc、Apache License 2.0）の声（やまと・みお）で作りました。作り方は `tools/voice.mjs`。
