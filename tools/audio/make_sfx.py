"""生成治愈系的短音效（WAV / 16bit / 22.05kHz 单声道）。

原则：慢起音、指数衰减、少谐波，听起来像风铃或木质敲击，而不是"电子提示音"。

用法： python tools/audio/make_sfx.py
输出： assets/audio/*.wav
"""

from pathlib import Path

import numpy as np
import wave

SR = 22050
OUT = Path(__file__).resolve().parents[2] / "assets" / "audio"
OUT.mkdir(parents=True, exist_ok=True)


def env(n, attack=0.005, decay=6.0):
    t = np.arange(n) / SR
    a = np.minimum(1.0, t / max(attack, 1e-4))
    d = np.exp(-t * decay)
    return a * d


def bell(freq, dur, decay=5.0, harmonics=(1.0, 0.35, 0.12), detune=0.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for i, amp in enumerate(harmonics):
        out += amp * np.sin(2 * np.pi * freq * (i + 1) * t + detune)
    return out * env(n, 0.004, decay)


def noise(dur, decay=8.0, lp=0.25):
    n = int(SR * dur)
    x = np.random.default_rng(7).normal(0, 1, n)
    # 一阶低通，去掉刺耳的高频
    y = np.zeros(n)
    acc = 0.0
    for i in range(n):
        acc += lp * (x[i] - acc)
        y[i] = acc
    return y * env(n, 0.002, decay)


def sweep(f0, f1, dur, decay=4.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f0 + (f1 - f0) * (t / dur)
    phase = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(phase) * env(n, 0.01, decay)


def mix(*parts):
    n = max(len(p) for p in parts)
    out = np.zeros(n)
    for p in parts:
        out[: len(p)] += p
    return out


def write(name, data, peak=0.7):
    data = data / (np.max(np.abs(data)) + 1e-9) * peak
    fade = int(0.01 * SR)
    data[-fade:] *= np.linspace(1, 0, fade)
    pcm = (data * 32767).astype(np.int16)
    path = OUT / f"{name}.wav"
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{name}.wav  {path.stat().st_size / 1024:.1f} KB")


# 糖球：清脆但不刺耳的风铃
write("coin", mix(bell(1046, 0.42, 7.0), bell(1568, 0.42, 9.0, harmonics=(0.6,)), ) * 0.8)

# 起跳：一段很短的上行气声
write("jump", mix(sweep(420, 760, 0.22, 7.0) * 0.35, noise(0.18, 10.0) * 0.25))

# 落地：闷闷的一下
write("land", mix(bell(130, 0.22, 14.0, harmonics=(1.0, 0.2)) * 0.5, noise(0.12, 16.0) * 0.5))

# 撞到：木质敲击，不吓人
write("hit", mix(bell(220, 0.5, 6.0, harmonics=(1.0, 0.4, 0.15)), bell(330, 0.4, 9.0) * 0.4))

# 按钮
write("click", bell(660, 0.12, 16.0) * 0.8)

# 里程碑：三音上行
write(
    "milestone",
    mix(
        np.pad(bell(523, 0.5, 5.0), (0, int(SR * 0.5))),
        np.pad(bell(659, 0.5, 5.0), (int(SR * 0.09), int(SR * 0.41))),
        np.pad(bell(784, 0.6, 4.0), (int(SR * 0.18), 0)),
    ),
)
