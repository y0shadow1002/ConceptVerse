"""View a ConceptVerse learning record or log a single verified interaction."""
import argparse
import json
import os
from pathlib import Path
import tempfile


def current(data, key=None):
    nodes = data['nodes']
    progress = data.get('progress', {})

    def step(n):
        i = progress.get(n['id'], {}).get('step', 0)
        if type(i) is not int or not 0 <= i <= len(n['steps']):
            raise ValueError('进度越界')
        return i

    done = {n['id'] for n in nodes if step(n) == len(n['steps'])}
    if key:
        node = next((n for n in nodes if n['id'] == key), None)
        if not node:
            raise ValueError('找不到节点')
    else:
        # Keep browser and tutor in sync, including older files without resumeId.
        remaining = [n for n in nodes if n['id'] not in done]
        node = next((n for n in remaining if n['id'] == data.get('resumeId')), None)
        if not node:
            node = next((n for n in remaining if step(n) or progress.get(n['id'], {}).get('log')), None)
        if not node:
            node = next((n for n in remaining if set(n['requires']) <= done), None)
        if not node:
            if len(done) != len(nodes):
                raise ValueError('请检查先修关系')
            return {'complete': True}
    i = step(node)
    return dict(id=node['id'], title=node['title'], step=i, total=len(node['steps']),
                source=node['source'], excerpt=node['excerpt'],
                pending=sorted(set(node['requires']) - done),
                recent=progress.get(node['id'], {}).get('log', [])[-6:],
                task=node['steps'][i] if node['id'] not in done else None)


def record(data, key, event, answer, feedback):
    item = current(data, key)
    if not item['task']:
        raise ValueError('该节点已完成')
    if event not in ('pass', 'retry', 'hint') or not feedback.strip() or len(feedback) > 5000 or len(answer) > 5000:
        raise ValueError('请检查事件、回答与反馈')
    if event != 'hint' and not answer.strip():
        raise ValueError('缺少学习者回答')
    rec = data.setdefault('progress', {}).setdefault(key, {})
    log = rec.setdefault('log', [])
    if not any(m['role'] == 'tutor' and m['text'] == item['task']['q'] for m in log):
        log.append({'role': 'tutor', 'text': item['task']['q']})
    if answer.strip():
        log.append({'role': 'user', 'text': answer})
    log.append({'role': 'tutor', 'text': feedback})
    rec['step'] = item['step'] + int(event == 'pass')
    rec['log'] = log[-60:]
    data['resumeId'] = key
    return current(data, key)


def save(data, path):
    with tempfile.NamedTemporaryFile('w', encoding='utf-8', dir=path.parent, delete=False) as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(f.name, path)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest='action', required=True)
    for action in ('show', 'record'):
        p = actions.add_parser(action)
        p.add_argument('course', type=Path)
        if action == 'show':
            p.add_argument('key', nargs='?')
        else:
            p.add_argument('key')
            p.add_argument('event', choices=['pass', 'retry', 'hint'])
            p.add_argument('answer')
            p.add_argument('feedback')
            p.add_argument('-o', '--output', type=Path, required=True)
    args = parser.parse_args()
    try:
        data = json.loads(args.course.read_text(encoding='utf-8-sig'))
        if args.action == 'show':
            out = current(data, args.key)
        else:
            out = record(data, args.key, args.event, args.answer, args.feedback)
            save(data, args.output)
        print(json.dumps(out, ensure_ascii=False, indent=2))
    except (ValueError, OSError, TypeError, KeyError, AttributeError) as exc:
        parser.error(str(exc))
