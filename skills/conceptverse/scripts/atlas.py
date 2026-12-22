"""Build portable ConceptVerse maps with Python 3.9+."""
import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess

ASSETS = Path(__file__).resolve().parents[1] / 'assets'


def check(course):
    def string(obj, key, limit=2000):
        val = obj.get(key)
        if not isinstance(val, str) or not val.strip() or len(val) > limit:
            raise ValueError(f'字段 {key} 需要 1–{limit} 个字符')
        return val

    string(course, 'title', 100)
    nodes = course.get('nodes')
    if not isinstance(nodes, list) or not 1 <= len(nodes) <= 16:
        raise ValueError('需要 1–16 个节点')
    seen = set()
    for n in nodes:
        key = string(n, 'id', 40)
        if not re.fullmatch('[a-z][a-z0-9_-]*', key) or key in seen or key == 'constructor':
            raise ValueError(f'节点 id 重复或无效 {key}')
        string(n, 'title', 60)
        string(n, 'source')
        string(n, 'excerpt')
        deps = n.get('requires')
        if not isinstance(deps, list) or len(set(deps)) != len(deps) or not set(deps) <= seen:
            raise ValueError(f'{key} 的先修项必须唯一且出现在前面，检查缺失或循环引用')
        seen.add(key)
        if not isinstance(n.get('steps'), list) or not 2 <= len(n['steps']) <= 4:
            raise ValueError(f'{key} 需要 2–4 步')
        for s in n['steps']:
            for field in ('q', 'hint', 'why'):
                string(s, field)
            if 'probe' in s:
                string(s, 'probe')
            answers = s.get('answers')
            if not isinstance(answers, list) or not answers or not all(isinstance(a, str) and a.strip() and len(a) <= 2000 for a in answers):
                raise ValueError(f'{key} 需要非空短答案列表')
        record = course.get('progress', {}).get(key, {})
        step = record.get('step', 0)
        if type(step) is not int or not 0 <= step <= len(n['steps']):
            raise ValueError(f'{key} 进度越界')
        log = record.get('log', [])
        if not isinstance(log, list):
            raise ValueError('log 必须是数组')
        for m in log:
            if m.get('role') not in ('user', 'tutor'):
                raise ValueError('无效的对话角色')
            string(m, 'text', 5000)
    if not set(course.get('progress', {})) <= seen:
        raise ValueError('存在未知节点的进度')
    return course


def build(course):
    payload = json.dumps(check(course), ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    html = (ASSETS / 'view.html').read_text(encoding='utf-8')
    for tag, file in [('STYLE', 'style.css'), ('ENGINE', 'engine.js'), ('APP', 'app.js')]:
        html = html.replace('<!--' + tag + '-->', (ASSETS / file).read_text(encoding='utf-8'))
    return html.replace('<!--DATA-->', payload)


def extract(path):
    exe = shutil.which('pdftotext')
    if exe:
        raw = subprocess.check_output([exe, '-enc', 'UTF-8', str(path.resolve()), '-'])
        pages = raw.decode('utf-8').split('\f')
    else:
        try:
            from pypdf import PdfReader
        except ImportError:
            raise ValueError('请安装 pdftotext 或 pypdf，或提供文本材料') from None
        pages = [p.extract_text() or '' for p in PdfReader(path).pages]
    if not any(p.strip() for p in pages):
        raise ValueError('没有可提取文字，请先 OCR')
    return '\n\n'.join(f'[PDF {i}]\n{p.strip()}' for i, p in enumerate(pages, 1) if p.strip())


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('action', choices=['build', 'extract'])
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    try:
        if args.source.resolve() == args.output.resolve():
            raise ValueError('源文件和输出不能相同')
        result = (extract(args.source) if args.action == 'extract'
                  else build(json.loads(args.source.read_text(encoding='utf-8-sig'))))
        args.output.write_bytes(result.encode('utf-8'))
    except (ValueError, OSError, TypeError, AttributeError, subprocess.SubprocessError) as exc:
        cli.error(str(exc))
