# Thu sẵn các cụm lời vô tuyến ra assets/radio/<đài>/<mã>.ogg. Chạy: node tools/radio_list.mjs > r.json && python tools/make_radio.py r.json [phần] [số phần]
# Giọng: Piper en_US libritts high, luyện từ đầu trên LibriTTS (CC BY 4.0).
import json, os, sys, subprocess, numpy as np, soundfile as sf
import onnxruntime as ort
_S = ort.InferenceSession
def S1(*a, **k): o = ort.SessionOptions(); o.intra_op_num_threads = 3; k['sess_options'] = o; return _S(*a, **k)
ort.InferenceSession = S1
from piper import PiperVoice, SynthesisConfig
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); L = json.load(open(sys.argv[1], encoding='utf-8')); i, n = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, 1)
M = json.load(open(R + '/tools/tts_src/en_high.onnx.json', encoding='utf-8'))['speaker_id_map']; WHO = {'DEL': 'p2411', 'GND': 'p3490', 'TWR': 'p5261', 'APP': 'p7434', 'ACC': 'p1913', 'LK': 'p3274', 'me': 'p6294'}
def key(t):
    h, k = 0x811c9dc5, 0x9e3779b9; m = 0xffffffff
    for c in map(ord, t): h = ((h ^ c) * 0x01000193) & m; k = (((k ^ c) * 0x85ebca6b) & m) ^ (k >> 13)
    b = lambda v: (b(v // 36) if v > 35 else '') + '0123456789abcdefghijklmnopqrstuvwxyz'[v % 36]
    return b(h) + b(k)
v = PiperVoice.load(R + '/tools/tts_src/en_high.onnx'); J = [(w, t) for w in L for t in L[w]][i::n]; T = 0
for w, t in J:
    d = f'{R}/assets/radio/{w}'; os.makedirs(d, exist_ok=True); f = f'{d}/{key(t)}.ogg'
    if os.path.exists(f): continue
    x = np.concatenate([c.audio_float_array for c in v.synthesize(t[0].upper() + t[1:] + '.', SynthesisConfig(speaker_id=M[WHO[w]], length_scale=.9, noise_scale=.45, noise_w_scale=.6))]); q = np.where(abs(x) > .012 * abs(x).max() / .5)[0]; x = x[max(0, q[0] - 300):q[-1] + 700]; x = x / max(abs(x).max(), 1e-6) * .8
    sf.write(f + '.tmp', x.astype('float32'), 22050, format='OGG', subtype='VORBIS', compression_level=.75); os.replace(f + '.tmp', f); T += len(x) / 22050
print(i, 'xong', round(T), 'giây')
