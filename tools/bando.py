# Dựng hoặc cập nhật bản đồ mã nguồn vào graphify-out/ (ngoài git): mã trong src, tools, tests và tiêu đề các tệp .md ở gốc. Không gọi mô hình, có bộ đệm nên chỉ tệp đổi mới phân tích lại.
# Chạy: C:/Users/<tên>/AppData/Local/Programs/Python/Python312/python.exe -X utf8 tools/bando.py   (cần pip install graphifyy)
# Tra: graphify def TÊN | callers TÊN | callees TÊN | outline TỆP | importers TỆP | query "..." | section "tệp.md#Tiêu đề"
import json, re, subprocess
from pathlib import Path
from graphify.analyze import god_nodes, suggest_questions, surprising_connections
from graphify.build import build_from_json
from graphify.cluster import cluster, score_all
from graphify.export import to_html, to_json
from graphify.extract import extract
from graphify.report import generate

def main():
    root, out = Path('.').resolve(), Path('graphify-out'); out.mkdir(exist_ok=True)
    ls = subprocess.run(['git', '-c', 'core.quotepath=off', 'ls-files', '-co', '--exclude-standard', 'src', 'tools', 'tests', '*.md'], capture_output=True, text=True, encoding='utf8', check=True).stdout.split('\n')
    code = [f for f in ls if f.endswith(('.js', '.mjs', '.py')) and Path(f).exists()]
    docs = [f for f in ls if f.endswith('.md') and '/' not in f and Path(f).exists()]
    r = extract([root / f for f in code + docs], cache_root=root, root=root)
    # Tài liệu nhắc đúng đường dẫn hoặc đúng tên một tệp duy nhất thì nối mục đó với tệp mã
    page = {}
    for n in r['nodes']:
        s = (n.get('source_file') or '').replace('\\', '/')
        if s and n['label'] == Path(s).name: page.setdefault(s, n['id'])
    base = {}
    for f in code: base.setdefault(Path(f).name, []).append(f)
    heads = {}
    for n in r['nodes']:
        if n.get('node_kind') in ('page', 'heading'): heads.setdefault(n['source_file'], []).append((int(n['source_location'][1:]), n['id']))
    seen = set(); extra = 0
    for d in docs:
        hs = sorted(heads.get(d, []))
        for i, line in enumerate(Path(d).read_text(encoding='utf8').split('\n'), 1):
            for m in re.findall(r'[\w./-]+\.(?:mjs|js|py)\b', line):
                hit = [f for f in code if f == m or f.endswith('/' + m)] if '/' in m else base.get(m, [])
                at = [h for l, h in hs if l <= i]
                if len(hit) == 1 and at and hit[0] in page and (at[-1], hit[0]) not in seen:
                    seen.add((at[-1], hit[0])); extra += 1
                    r['edges'].append(dict(source=at[-1], target=page[hit[0]], relation='references', confidence='EXTRACTED', source_file=d, source_location=f'L{i}', weight=1.0, _origin='ast'))
    G = build_from_json(r, root=str(root), directed=False)
    com = cluster(G); co = score_all(G, com); deg = dict(G.degree())
    # Tên cụm: tệp có nhiều nút nhất trong cụm
    lab = {}
    for c, ns in com.items():
        cnt = {}
        for n in ns: s = (G.nodes[n].get('source_file') or '').replace('\\', '/'); cnt[s] = cnt.get(s, 0) + 1
        top = max(cnt, key=cnt.get); lab[c] = '/'.join(top.split('/')[-3:]) or G.nodes[max(ns, key=deg.get)].get('label', str(c))
    files = {'code': code, 'document': docs, 'paper': [], 'image': [], 'video': []}
    det = dict(files=files, total_files=len(code + docs), total_words=sum(len(Path(f).read_text(encoding='utf8', errors='ignore').split()) for f in code + docs), skipped_sensitive=[], needs_graph=True, warning=None)
    if not to_json(G, com, str(out / 'graph.json'), force=True, community_labels=lab): raise SystemExit('không ghi được graph.json')
    (out / 'GRAPH_REPORT.md').write_text(generate(G, com, co, lab, god_nodes(G), surprising_connections(G, com), det, {'input': 0, 'output': 0}, str(root), suggested_questions=suggest_questions(G, com, lab)), encoding='utf8')
    to_html(G, com, str(out / 'graph.html'), community_labels=lab)
    print(f'{len(code)} tệp mã, {len(docs)} tài liệu: {G.number_of_nodes()} nút, {G.number_of_edges()} cạnh, {len(com)} cụm, {extra} chỗ tài liệu nhắc tới mã')

if __name__ == '__main__': main()
