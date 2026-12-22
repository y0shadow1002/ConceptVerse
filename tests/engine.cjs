const test=require('node:test');
const assert=require('node:assert/strict');
const core=require('../skills/conceptverse/assets/engine.js');
const fixture=()=>structuredClone(require('../examples/probability.json'));

test('short answers, fractions, punctuation, invalid denominators',()=>{
  for(const answer of [' １／２。','0.5','50%','2/4']) assert.ok(core.matches(answer,['1/2']));
  for(const answer of ['0/0','1/0','2','不是 1/2','']) assert.equal(core.matches(answer,['1/2']),false);
});
test('complete a whole course in prerequisite order',()=>{
  const c=core.validate(fixture()), seen=[];
  while(seen.length<c.nodes.length){
    const n=core.suggest(c);
    assert.ok(n.requires.every(x=>seen.includes(x)));
    for(const task of n.steps){
      assert.ok(core.matches(task.answers[0],task.answers));
      c.progress[n.id].step++;
    }
    seen.push(n.id);
  }
  assert.equal(core.suggest(c),undefined);
});
test('invalid references and progress are rejected',()=>{
  const c=fixture();c.nodes[0].requires=['space'];assert.throws(()=>core.validate(c));
  const d=fixture();d.progress={space:{step:3}};assert.throws(()=>core.validate(d));
});
test('outlines retain section content and generate recall tasks',()=>{
  const c=core.outline('# 图形\n## 三角形\n由三条边围成。\n## 四边形\n由四条边围成。');
  assert.equal(c.nodes.length,2);
  assert.equal(c.nodes[1].steps[0].answers[0],'四边形');
  assert.equal(core.outline('变量：可变化的量').nodes[0].title,'变量');
  assert.throws(()=>core.outline('## 标题'));
});
