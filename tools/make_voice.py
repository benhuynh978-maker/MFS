# Kết xuất lời thoại cố định ra assets/voice/*.ogg. Chạy: .venv/Scripts/python tools/make_voice.py
# Giọng: Piper vais1000 (vi, CC BY 4.0), libritts high (en, CC BY 4.0, luyện từ đầu). Chỉ dùng lúc làm game. Thêm --en để thu lại riêng tiếng Anh.
import json, subprocess, os, numpy as np, soundfile as sf
from piper import PiperVoice, SynthesisConfig
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O = R + '/assets/voice'; os.makedirs(O, exist_ok=True)
L = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import('./src/app/lines.js').then(m=>process.stdout.write(JSON.stringify([m.VI,m.SAYV,m.EN,m.CALL])))"], cwd=R).decode('utf-8'))
vi = PiperVoice.load(R + '/tools/tts_src/vi.onnx'); en = PiperVoice.load(R + '/tools/tts_src/en_high.onnx'); SP = json.load(open(R + '/tools/tts_src/en_high.onnx.json', encoding='utf-8'))['speaker_id_map']
def out(name, v, text, cfg):
    if '--all' not in __import__('sys').argv and not ('--en' in __import__('sys').argv and v is en) and os.path.exists(f'{O}/{name}.ogg'): return 0  # chỉ tạo tệp còn thiếu
    x = np.concatenate([c.audio_float_array for c in v.synthesize(text, cfg)]); k = np.where(abs(x) > .012)[0]; x = x[max(0, k[0] - 300):k[-1] + 1500]; x = x / max(abs(x).max(), 1e-6) * .85; sf.write(f'{O}/{name}.ogg', x.astype('float32'), v.config.sample_rate, format='OGG', subtype='VORBIS'); return len(x) / v.config.sample_rate
T = 0
for k, t in L[0].items(): T += out(k, vi, L[1].get(k, t), SynthesisConfig(length_scale=.94 if k[0] == 'g' else 1.04))
for k, t in L[2].items(): T += out(k, en, t, SynthesisConfig(speaker_id=SP['p2411'], length_scale=1.05))
for k, t in L[3].items(): T += out('c_' + k, en, t, SynthesisConfig(speaker_id=SP['p476'], length_scale=.92, noise_scale=.4))
print('xong', round(T), 'giây tiếng', sum(os.path.getsize(O + '/' + f) for f in os.listdir(O)) // 1024, 'KB')
