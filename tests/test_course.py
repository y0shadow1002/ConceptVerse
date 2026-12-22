import copy
from io import BytesIO
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT)] + [str(ROOT / 'skills' / name / 'scripts') for name in ('conceptverse', 'socratic')]
import atlas
import session
import server


class CourseTests(unittest.TestCase):
    def setUp(self):
        self.course = json.loads((ROOT / 'examples/probability.json').read_text(encoding='utf-8'))

    def test_release_matches_source(self):
        self.assertEqual(atlas.build(self.course), (ROOT / 'index.html').read_text(encoding='utf-8'))

    def test_isolated_html_data(self):
        self.course['title'] = '</script><script>alert(1)</script>'
        html = atlas.build(self.course)
        self.assertNotIn(self.course['title'], html)
        self.assertIn(r'\u003c/script>', html)

    def test_bad_graph(self):
        for refs in (['unknown'], ['space'], ['classic'], ['event', 'event']):
            c = copy.deepcopy(self.course)
            c['nodes'][0]['requires'] = refs
            self.assertRaises(ValueError, atlas.check, c)

    def test_retry_then_resume(self):
        c = self.course
        for event in ('hint', 'retry'):
            res = session.record(c, 'space', event, '不确定', '试试列举')
            self.assertEqual(res['step'], 0)
        self.assertEqual(session.current(c, 'conditional')['pending'], ['classic', 'joint'])
        session.record(c, 'space', 'pass', '6', '对')
        log = c['progress']['space']['log']
        self.assertEqual(sum(m['text'] == c['nodes'][0]['steps'][0]['q'] for m in log), 1)
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / 'study.json'
            session.save(c, path)
            saved = atlas.check(json.loads(path.read_text(encoding='utf-8')))
            self.assertEqual(session.current(saved)['step'], 1)
            self.assertIn('奇偶', atlas.build(saved))
            session.record(saved, 'space', 'pass', '2', '对')
            self.assertEqual(session.current(saved)['id'], 'event')
            self.assertRaises(ValueError, session.record, saved, 'space', 'pass', '2', '对')

    def test_full_path(self):
        for n in self.course['nodes']:
            for step in n['steps']:
                session.record(self.course, n['id'], 'pass', step['answers'][0], step['why'])
        self.assertTrue(session.current(self.course)['complete'])

    @patch.dict(os.environ, {'CV_ENDPOINT': 'https://example.invalid/chat/completions', 'CV_MODEL': 'demo'})
    @patch('server.urllib.request.build_opener')
    def test_model_protocol(self, opener):
        task = self.course['nodes'][0]
        ask = dict(title=task['title'], excerpt=task['excerpt'], step=task['steps'][0],
                   log=[{'role': 'user', 'text': '6'}])
        for val in (True, 'false'):
            fake = {'choices': [{'message': {'content': json.dumps({'pass': val, 'feedback': '反馈'})}}]}
            opener.return_value.open.return_value = BytesIO(json.dumps(fake).encode())
            if val is True:
                self.assertIs(server.coach(ask)['pass'], True)
            else:
                self.assertRaises(ValueError, server.coach, ask)
