"""生成一段可无缝循环的治愈系 BGM（五声音阶 · 72 BPM · 8 小节）。

做法：所有音符都写进一个"环形缓冲"，音符尾巴自动绕回开头，
所以循环点天然连续，不需要淡入淡出。

输出：assets/audio/bgm.mp3（lameenc 编码，64kbps 单声道）
用法：python tools/audio/make_bgm.py
"""

from pathlib import Path

import lameenc
import numpy as np

SR = 22050
BPM = 72
BEATS = 32  # 8 小节 × 4 拍
DURATION = BEATS * 60.0 / BPM
N = int(round(SR * DURATION))

rng = np.random.default_rng(20261125)


def note_freq(semitones_from_a4):
    return 440.0 * (2 ** (semitones_from_a4 / 12.0))


# 五声音阶（D 大调）：D E F# A B
PENTA = [-1200, -900, -700, -400, 0, 200, 400, 600, 700]  # 相对 A4 的半音，覆盖 D4..D5
NAMES = {
    "D2": -1900,
    "A1": -2400,
    "B1": -2200,
    "G1": -2600,
    "D3": -1200,
    "A2": -1700,
    "D4": -700,
    "E4": -500,
    "F#4": -300,
    "A4": 0,
    "B4": 200,
    "D5": 500,
    "A5": 1200,
}

buf = np.zeros(N, dtype=np.float64)


def write(samples, start):
    """把一段音频环形写入缓冲（尾巴自动绕回开头）。"""
    idx = (start + np.arange(len(samples))) % N
    np.add.at(buf, idx, samples)


def sine(freq, dur, amp, attack=0.01, decay=3.0, harmonics=(1.0,)):
    n = int(SR * dur)
    t = np.arange(n) / SR
    env = np.minimum(1.0, t / max(attack, 1e-4)) * np.exp(-t * decay)
    out = np.zeros(n)
    for i, h in enumerate(harmonics):
        out += h * np.sin(2 * np.pi * freq * (i + 1) * t)
    return out * env * amp


def pluck(freq, dur=1.4, amp=0.18):
    """拨弦：轻微下滑音 + 谐波快速衰减，接近古筝/琵琶的听感。"""
    n = int(SR * dur)
    t = np.arange(n) / SR
    bend = 1.0 + 0.012 * np.exp(-t * 40)  # 起音高一点，迅速回落
    phase = 2 * np.pi * np.cumsum(freq * bend) / SR
    env = np.minimum(1.0, t / 0.006) * np.exp(-t * 3.2)
    out = (
        np.sin(phase) * 1.0
        + np.sin(phase * 2.0) * 0.28 * np.exp(-t * 2.0)
        + np.sin(phase * 3.0) * 0.12 * np.exp(-t * 3.0)
    )
    return out * env * amp


def pad(freqs, dur, amp=0.075):
    """长音铺底：慢起慢收，轻微失谐制造温暖感。"""
    n = int(SR * dur)
    t = np.arange(n) / SR
    attack = 0.9
    release = 1.4
    env = np.minimum(1.0, t / attack)
    env *= np.minimum(1.0, np.maximum(0.0, (dur - t) / release))
    out = np.zeros(n)
    for f in freqs:
        for det in (-0.15, 0.15):
            out += np.sin(2 * np.pi * (f + det) * t + rng.uniform(0, 6.28)) * 0.5
    return out * env * amp / max(1, len(freqs))


def woodblock(amp=0.05):
    n = int(SR * 0.12)
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * 880 * t) * np.exp(-t * 40)
    click = rng.normal(0, 1, n) * np.exp(-t * 120) * 0.5
    return (tone + click) * amp


def shaker(amp=0.018):
    n = int(SR * 0.09)
    t = np.arange(n) / SR
    x = rng.normal(0, 1, n)
    # 一阶低通，去掉刺耳高频
    y = np.zeros(n)
    acc = 0.0
    for i in range(n):
        acc += 0.35 * (x[i] - acc)
        y[i] = acc
    return y * np.exp(-t * 60) * amp


def bell(freq, dur=3.2, amp=0.05):
    return sine(freq, dur, amp, attack=0.004, decay=2.4, harmonics=(1.0, 0.3, 0.1))


# ---------------- 编曲 ----------------

beat = 60.0 / BPM
bar = 4 * beat

# 和弦：D - A - Bm - G（I V vi IV），每小节一个
chords = [
    (NAMES["D2"], [NAMES["D3"], NAMES["A2"]]),
    (NAMES["A1"], [NAMES["A2"], NAMES["D4"]]),
    (NAMES["B1"], [NAMES["B1"] + 1200, NAMES["D4"]]),
    (NAMES["G1"], [NAMES["G1"] + 1200, NAMES["D4"]]),
]

for b in range(8):
    root, voices = chords[b % 4]
    start = int(b * bar * SR)
    # 低音：第 1、3 拍
    write(sine(note_freq(root), 1.6, 0.11, attack=0.02, decay=2.4, harmonics=(1.0, 0.25)), start)
    write(sine(note_freq(root), 1.4, 0.08, attack=0.02, decay=2.6), start + int(2 * beat * SR))
    # 铺底和弦
    freqs = [note_freq(v) for v in voices]
    write(pad(freqs, bar * 0.98, amp=0.075), start)

# 旋律：每小节 2~3 个音，空拍留白
melody_pattern = [
    [0, 1.5, 2.5],
    [0, 2.0],
    [0.5, 2.0, 3.0],
    [0, 1.5],
    [0, 1.0, 2.5],
    [0.5, 2.0],
    [0, 1.5, 3.0],
    [0, 2.0],
]
scale = [NAMES["D4"], NAMES["E4"], NAMES["F#4"], NAMES["A4"], NAMES["B4"], NAMES["D5"]]
for b in range(8):
    for k, pos in enumerate(melody_pattern[b]):
        degree = (b * 2 + k * 3) % len(scale)
        start = int((b * bar + pos * beat) * SR)
        write(pluck(note_freq(scale[degree]), 1.6, 0.16), start)

# 高音铃铛：第 1、5 小节开头
for b in (0, 4):
    write(bell(note_freq(NAMES["D5"]), 3.2, 0.05), int(b * bar * SR))
write(bell(note_freq(NAMES["A5"]), 3.0, 0.035), int(5 * bar * SR))

# 轻打击：第 2、4 拍的木头声 + 八分音符沙锤
for b in range(8):
    for off in (1, 3):
        write(woodblock(0.045), int((b * bar + off * beat) * SR))
    for off in (0.5, 1.5, 2.5, 3.5):
        write(shaker(0.014), int((b * bar + off * beat) * SR))

# 空气底噪（很轻，用来把乐器"粘"在一起）
air = rng.normal(0, 1, N)
acc = 0.0
for i in range(N):
    acc += 0.02 * (air[i] - acc)
    air[i] = acc
buf += air * 0.006

# 去直流 + 归一化
buf -= np.mean(buf)
peak = np.max(np.abs(buf)) + 1e-9
buf = buf / peak * 0.82

# 轻微的软饱和，让声音更"暖"
buf = np.tanh(buf * 1.15) * 0.85

pcm = (buf * 32767).astype(np.int16)

enc = lameenc.Encoder()
enc.set_bit_rate(64)
enc.set_in_sample_rate(SR)
enc.set_channels(1)
enc.set_quality(2)
mp3 = enc.encode(pcm.tobytes()) + enc.flush()

out = Path(__file__).resolve().parents[2] / "assets" / "audio" / "bgm.mp3"
out.write_bytes(mp3)
print(f"bgm.mp3  {out.stat().st_size / 1024:.1f} KB  {DURATION:.2f}s  loop-ready")
