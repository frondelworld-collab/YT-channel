#!/usr/bin/env python3
"""
Procedural cinematic audio synthesizer for "Gravity Turns Off At Noon" (59.20s @ 48kHz stereo).
Generates:
  - assets/audio/bgm.wav
  - assets/audio/sfx.wav
"""
import math, os, wave
import numpy as np

SR = 48000
DUR = 59.20
N = int(SR * DUR)
t = np.arange(N, dtype=np.float64) / SR

def env_ad(tt, start, atk, dec, amp=1.0):
    x = tt - start
    out = np.zeros_like(tt)
    m1 = (x >= 0) & (x < atk)
    m2 = (x >= atk) & (x < atk + dec)
    if atk > 0:
        out[m1] = (x[m1] / atk) * amp
    if dec > 0:
        out[m2] = amp * np.exp(-4.5 * (x[m2] - atk) / dec)
    return out

def smoothstep(a, b, x):
    u = np.clip((x - a) / max(1e-6, b - a), 0.0, 1.0)
    return u * u * (3.0 - 2.0 * u)

# ---------------- BGM TRACK ----------------
bgm_l = np.zeros(N, dtype=np.float64)
bgm_r = np.zeros(N, dtype=np.float64)

chords_act1 = [
    (0.0, 3.6, [174.61, 220.0, 261.63, 329.63]),
    (3.6, 7.5, [196.00, 246.94, 293.66, 349.23]),
    (7.5, 11.2, [130.81, 196.00, 246.94, 329.63]),
]
for s, e, freqs in chords_act1:
    mask = smoothstep(s, s + 0.6, t) * (1.0 - smoothstep(e - 0.8, e, t))
    for i, f in enumerate(freqs):
        ph = 2 * np.pi * f * t + 0.15 * np.sin(2 * np.pi * 1.6 * t + i)
        sig = (np.sin(ph) * 0.65 + np.sin(ph * 2.0) * 0.12) * mask * 0.085
        pan = 0.35 + 0.3 * (i / max(1, len(freqs) - 1))
        bgm_l += sig * (1.0 - pan)
        bgm_r += sig * pan

arp_notes = [220.0, 261.63, 329.63, 392.00, 493.88, 392.00, 329.63, 261.63]
step_dt = 0.42
for k in range(int((43.6 - 11.0) / step_dt)):
    st = 11.0 + k * step_dt
    f = arp_notes[k % len(arp_notes)] * (1.0 if st < 27.0 else 1.12246)
    e = env_ad(t, st, 0.025, 0.68, 0.075)
    sig = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 1.5 * t)) * e
    pan = 0.5 + 0.35 * math.sin(k * 0.9)
    bgm_l += sig * (1.0 - pan)
    bgm_r += sig * pan

sub_env = smoothstep(14.0, 17.5, t) * (1.0 - smoothstep(43.4, 43.80, t))
sub_f = 48.99 + 6.0 * smoothstep(28.0, 40.0, t)
sub_sig = (np.sin(2 * np.pi * sub_f * t) * 0.8 + np.sin(2 * np.pi * sub_f * 2.0 * t) * 0.25) * sub_env * 0.22
bgm_l += sub_sig
bgm_r += sub_sig

silence_gate = 1.0 - (smoothstep(43.72, 43.82, t) * (1.0 - smoothstep(46.35, 46.50, t)))
bgm_l *= silence_gate
bgm_r *= silence_gate

act4_env = smoothstep(46.45, 47.4, t) * (1.0 - smoothstep(52.8, 54.4, t))
for i, f in enumerate([130.81, 196.00, 261.63, 329.63, 392.00]):
    sig = np.sin(2 * np.pi * f * t) * act4_env * 0.08
    bgm_l += sig * (0.6 - i * 0.05)
    bgm_r += sig * (0.4 + i * 0.05)

twist_env = smoothstep(54.7, 55.5, t) * (1.0 - smoothstep(58.8, 59.2, t))
twist_sub = (np.sin(2 * np.pi * 41.2 * t) * 0.7 + np.sin(2 * np.pi * 58.27 * t) * 0.45 + np.sin(2 * np.pi * 82.4 * t) * 0.25)
bgm_l += twist_sub * twist_env * 0.26
bgm_r += twist_sub * twist_env * 0.26

# ---------------- SFX TRACK ----------------
sfx_l = np.zeros(N, dtype=np.float64)
sfx_r = np.zeros(N, dtype=np.float64)
rng = np.random.default_rng(42)
white = rng.standard_normal(N)

def add_sfx(sig, pan=0.5):
    global sfx_l, sfx_r
    sfx_l += sig * (1.0 - pan)
    sfx_r += sig * pan

for hit in range(3):
    st = 3.68 + hit * 0.72
    be = env_ad(t, st, 0.008, 1.9, 0.36 - hit * 0.06)
    bell = (np.sin(2*np.pi*293.66*t)*0.6 + np.sin(2*np.pi*587.33*t)*0.32 + np.sin(2*np.pi*880.0*t)*0.18 + np.sin(2*np.pi*1402*t)*0.08) * be
    add_sfx(bell, 0.5)

whoosh1 = white * env_ad(t, 4.45, 0.35, 1.35, 0.24)
add_sfx(whoosh1 * 0.55 + np.sin(2*np.pi*(180 - 95*smoothstep(4.5, 5.8, t))*t) * env_ad(t, 4.5, 0.08, 1.1, 0.28), 0.5)
add_sfx(np.sin(2*np.pi*1046.5*t) * env_ad(t, 9.18, 0.01, 0.85, 0.16), 0.45)

for j, freq in enumerate([523.25, 659.25, 783.99, 1046.5, 1318.5]):
    e = env_ad(t, 12.10 + j * 0.22, 0.05, 1.3, 0.11)
    add_sfx(np.sin(2*np.pi*freq*t) * e, 0.3 + j * 0.1)

wind_env = smoothstep(14.9, 16.5, t) * (1.0 - smoothstep(26.5, 31.0, t))
wind_filt = np.convolve(white, np.ones(24)/24, mode="same")
wind_mod = 0.65 + 0.35 * np.sin(2 * np.pi * 0.35 * t)
add_sfx(wind_filt * wind_env * wind_mod * 0.34, 0.48)
add_sfx(np.sin(2*np.pi*68*t) * env_ad(t, 18.6, 0.12, 1.6, 0.24), 0.55)

snap_env = env_ad(t, 24.15, 0.004, 0.22, 0.35)
add_sfx(white * snap_env, 0.42)
clang_e = env_ad(t, 34.80, 0.005, 1.45, 0.34)
add_sfx((np.sin(2*np.pi*415*t) + 0.5*np.sin(2*np.pi*928*t) + 0.3*np.sin(2*np.pi*1620*t)) * clang_e, 0.52)

solar_e = smoothstep(36.5, 38.0, t) * (1.0 - smoothstep(43.2, 43.75, t))
add_sfx((np.sin(2*np.pi*146.83*t)*0.5 + np.sin(2*np.pi*220.0*t)*0.3) * solar_e * 0.18, 0.5)

click_e = env_ad(t, 43.80, 0.001, 0.065, 0.72)
add_sfx((np.sin(2*np.pi*1850*t)*0.55 + np.sin(2*np.pi*3200*t)*0.35 + white*0.35) * click_e, 0.5)

boom_e = env_ad(t, 46.65, 0.01, 1.85, 0.65)
boom_freq = 92.0 * np.exp(-2.8 * np.maximum(0.0, t - 46.65)) + 34.0
add_sfx(np.sin(2*np.pi*boom_freq*t) * boom_e + np.convolve(white, np.ones(12)/12, mode="same") * env_ad(t, 48.05, 0.04, 2.2, 0.42), 0.5)

hay_e = env_ad(t, 51.65, 0.012, 0.42, 0.35)
add_sfx(np.convolve(white, np.ones(36)/36, mode="same") * hay_e + np.sin(2*np.pi*85*t)*env_ad(t, 51.65, 0.01, 0.3, 0.3), 0.5)

tick_e = env_ad(t, 55.15, 0.001, 0.09, 0.65)
add_sfx((np.sin(2*np.pi*2100*t)*0.6 + np.sin(2*np.pi*940*t)*0.4) * tick_e, 0.5)
rumble_e = smoothstep(55.9, 57.2, t) * (1.0 - smoothstep(58.9, 59.2, t))
rumble_noise = np.convolve(white, np.ones(64)/64, mode="same")
add_sfx((rumble_noise * 0.65 + np.sin(2*np.pi*36.0*t)*0.5) * rumble_e * 0.55, 0.5)

def write_wav(path, l, r):
    peak = max(np.max(np.abs(l)), np.max(np.abs(r)), 1e-6)
    scale = min(1.0, 0.88 / peak)
    stereo = np.stack([l * scale, r * scale], axis=-1)
    pcm = (np.clip(stereo, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

os.makedirs("assets/audio", exist_ok=True)
write_wav("assets/audio/bgm.wav", bgm_l, bgm_r)
write_wav("assets/audio/sfx.wav", sfx_l, sfx_r)
print("Wrote assets/audio/bgm.wav and assets/audio/sfx.wav cleanly (59.20s @ 48kHz)")
