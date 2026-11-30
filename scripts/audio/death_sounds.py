# Dev-only: builds the cadet death sounds from the owner's picks among the candidate sets (2026-11-30).
#   playerDeathCrash-1.wav    = deathMetalCrash #16
#   playerDeathCrash-2.wav    = deathMetalCrash #15 and #10 mixed together
#   playerDeathShutdown-1.wav = deathPowerDown #4
#   playerDeathShutdown-2/3   = deathPowerDown #6 / #7, time-compressed (pitch kept, WSOLA) to #4's length
#   playerDeathBurn-1.wav     = deathBurn #1 ("INCINERATE", owner's pick 2026-11-30)
# All levelled to the loudness of the existing playerDeath clips. Usage: python scripts/audio/death_sounds.py
import numpy as np, wave, os

ROOT = 'E:/bomber_frenzy/'
C = ROOT + 'dev/sfx-candidates/'
OUT = ROOT + 'src/assets/sfx/'
SR = 22050


def read(p):
    with wave.open(p) as w:
        assert w.getframerate() == SR and w.getnchannels() == 1
        return np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float64) / 32767


def write(p, x):
    x = np.clip(x, -1, 1)
    with wave.open(p, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(np.round(x * 32767).astype('<i2').tobytes())


def loud_rms(x):
    # RMS of the loudest half second (what you hear as the clip's loudness).
    n = int(0.5 * SR)
    if len(x) <= n:
        return np.sqrt((x ** 2).mean())
    c = np.convolve(x ** 2, np.ones(n) / n, mode='valid')
    return np.sqrt(c.max())


def wsola(x, out_len, N=1024, tol=300):
    """Time-stretch x to out_len samples without changing pitch (waveform-similarity overlap-add)."""
    Hs = N // 2
    rate = (len(x) - N) / max(1, out_len - N)
    win = np.hanning(N)
    y = np.zeros(out_len + N)
    norm = np.zeros(out_len + N)
    xp = np.concatenate([x, np.zeros(N + tol * 2)])
    prev = 0
    k = 0
    while k * Hs + N <= out_len + N and k * Hs < out_len:
        nominal = int(k * Ha) if (Ha := rate * Hs) else 0
        if k == 0:
            pos = 0
        else:
            nat = xp[prev + Hs: prev + Hs + N]
            best, bpos = -np.inf, nominal
            for d in range(-tol, tol + 1, 4):
                c = nominal + d
                if c < 0 or c + N > len(xp):
                    continue
                v = np.dot(nat, xp[c:c + N])
                if v > best:
                    best, bpos = v, c
            pos = bpos
        seg = xp[pos:pos + N] * win
        y[k * Hs:k * Hs + N] += seg
        norm[k * Hs:k * Hs + N] += win
        prev = pos
        k += 1
    norm[norm < 1e-6] = 1
    y = (y / norm)[:out_len]
    fade = int(0.03 * SR)
    y[-fade:] *= np.linspace(1, 0, fade)
    return y


ref = np.mean([loud_rms(read(OUT + f'playerDeath-{i}.wav')) for i in (1, 2, 3)])


def level(x):
    x = x * (ref / max(1e-9, loud_rms(x)))
    peak = np.abs(x).max()
    return x * (0.95 / peak) if peak > 0.95 else x


crash = 'deathMetalCrash/'
a = read(C + crash + '16.wav')
b15 = read(C + crash + '15.wav')
b10 = read(C + crash + '10.wav')
mix = np.zeros(max(len(b15), len(b10)))
mix[:len(b15)] += b15
mix[:len(b10)] += b10
write(OUT + 'playerDeathCrash-1.wav', level(a))
write(OUT + 'playerDeathCrash-2.wav', level(mix))

pd = 'deathPowerDown/'
p4 = read(C + pd + '04.wav')
write(OUT + 'playerDeathShutdown-1.wav', level(p4))
for i, n in ((2, '06'), (3, '07')):
    x = read(C + pd + n + '.wav')
    write(OUT + f'playerDeathShutdown-{i}.wav', level(wsola(x, len(p4))))

write(OUT + 'playerDeathBurn-1.wav', level(read(C + 'deathBurn/01.wav')))
print('ref rms', round(ref, 3), 'shutdown length', round(len(p4) / SR, 3))
