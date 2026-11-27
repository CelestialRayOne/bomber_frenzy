import struct

BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
SR = [44100, 48000, 32000]  # MPEG-1 sample rate index


def crc16(data, crc=0):
    for b in data:
        crc ^= b
        for _ in range(8):
            crc = (crc >> 1) ^ 0xA001 if crc & 1 else crc >> 1
    return crc


def frames_of(d):
    out, i = [], 0
    while i + 4 <= len(d):
        h = int.from_bytes(d[i:i + 4], 'big')
        assert (h >> 21) & 0x7FF == 0x7FF, f'desync at {i}'
        size = 144 * BR[(h >> 12) & 15] * 1000 // SR[(h >> 10) & 3] + ((h >> 9) & 1)
        out.append((i, size)); i += size
    return out


def add_info_tag(d, nsamples, delay=576):
    """Prepend a CBR "Info" frame with a LAME extension (encoder delay/padding) so decoders trim to nsamples."""
    fr = frames_of(d)
    h = int.from_bytes(d[:4], 'big') & ~(1 << 9)  # same header, no padding byte
    assert (h >> 6) & 3 != 3, 'mono layout not handled'
    size = 144 * BR[(h >> 12) & 15] * 1000 // SR[(h >> 10) & 3]
    pad = len(fr) * 1152 - delay - nsamples
    assert 0 <= pad < 4096, pad
    f = bytearray(size)
    f[0:4] = h.to_bytes(4, 'big')
    o = 4 + 32
    total = len(d) + size
    toc = bytes(min(255, (fr[min(len(fr) - 1, len(fr) * k // 100)][0] + size) * 256 // total) for k in range(100))
    f[o:o + 120] = b'Info' + struct.pack('>III', 0x0F, len(fr), total) + toc + struct.pack('>I', 50)
    o += 120
    ext = bytearray(36)
    ext[0:9] = b'LAME3.100'
    ext[9] = 0x01  # rev 0, CBR
    ext[10] = 0xC0  # lowpass / 100 Hz (approx.)
    ext[20] = BR[(h >> 12) & 15] if BR[(h >> 12) & 15] < 255 else 255
    ext[21:24] = ((delay << 12) | pad).to_bytes(3, 'big')
    ext[28:32] = struct.pack('>I', total)
    ext[32:34] = struct.pack('>H', crc16(d))
    f[o:o + 36] = ext
    f[190:192] = struct.pack('>H', crc16(bytes(f[:190])))
    return bytes(f) + d, pad
