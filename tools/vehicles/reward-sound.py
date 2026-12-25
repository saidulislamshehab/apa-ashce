"""Render the original compressed-air release, latch and metallic ring for the reward."""
import math
import random
import struct
import wave
from pathlib import Path

rate = 24000
noise = random.Random(17)
samples = bytearray()
smooth = 0.0
for frame in range(int(rate * 1.12)):
    t = frame / rate
    white = noise.uniform(-1, 1)
    smooth += 0.16 * (white - smooth)
    air = smooth * math.exp(-((t - .18) / .115) ** 2)
    ring = 0.0
    for impact, level in ((.23, .36), (.30, .23)):
        dt = t - impact
        if dt >= 0:
            for hz, gain, decay in ((820, .45, 11), (1951, .36, 7), (3727, .25, 15)):
                ring += level * gain * math.sin(2 * math.pi * hz * dt) * math.exp(-decay * dt)
            ring += white * level * math.exp(-95 * dt)
    samples.extend(struct.pack('<h', round(24000 * (air + ring))))
with wave.open(str(Path(__file__).resolve().parents[2] / 'public/audio/vehicle-unlock.wav'), 'wb') as out:
    out.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
    out.writeframes(samples)

