'use strict';
const Core = (() => {
  const validText = (s, length=2000) => typeof s === 'string' && s.trim() && s.length <= length;
  function validate(c) {
    if (!validText(c?.title,100) || !Array.isArray(c.nodes) || !c.nodes.length || c.nodes.length > 16)
      throw Error('请提供带标题和 1–16 个知识点的课程。');
    const seen = new Set();
    c.progress ??= {};
    if (typeof c.progress !== 'object' || Array.isArray(c.progress)) throw Error('进度格式不正确');
    for (const n of c.nodes) {
      if (!validText(n?.id,40) || !/^[a-z][a-z0-9_-]*$/.test(n.id) || n.id==='constructor' || seen.has(n.id)
          || !validText(n.title,60) || !validText(n.source) || !validText(n.excerpt)
          || !Array.isArray(n.requires) || !n.requires.every(k=>seen.has(k)) || new Set(n.requires).size !== n.requires.length)
        throw Error('请检查节点、出处和先修顺序。');
      seen.add(n.id);
      if (!Array.isArray(n.steps) || n.steps.length<2 || n.steps.length>4 ||
          !n.steps.every(s=>[s.q,s.hint,s.why].every(x=>validText(x)) && (s.probe===undefined||validText(s.probe)) && Array.isArray(s.answers) &&
            s.answers.length && s.answers.every(a=>validText(a))))
        throw Error(n.title+' 的题组格式有误');
      const p=c.progress[n.id] ?? {};
      p.step ??= 0;
      p.log ??= [];
      if (!Number.isInteger(p.step) || p.step<0 || p.step>n.steps.length || !Array.isArray(p.log) ||
          !p.log.every(m=>['user','tutor'].includes(m.role)&&validText(m.text,5000))) throw Error('学习进度格式有误');
      c.progress[n.id]=p;
    }
    if(Object.keys(c.progress).some(id=>!seen.has(id))) throw Error('存在未知进度');
    return c;
  }
  function normalize(a) {
    return a.normalize('NFKC').trim().replace(/[\s。！？!?.，,]+$/u,'').replace(/\s+/g,'');
  }
  function number(s){
    if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\/\d+|%)?$/.test(s)) return NaN;
    const [a,b]=s.replace('%','').split('/');
    return Number(a)/(b===undefined?(s.endsWith('%')?100:1):Number(b));
  }
  function matches(answer, choices){
    const a=normalize(answer), value=number(a);
    return choices.some(choice=>{
      const b=normalize(choice);
      return (a!=='' && a===b) || (Number.isFinite(value) && value===number(b));
    });
  }
  function suggest(c){
    const done=id=>c.progress[id].step===c.nodes.find(n=>n.id===id).steps.length;
    // Match session.py: an explicit learning path can skip prerequisites.
    const open=c.nodes.filter(n=>!done(n.id));
    return open.find(n=>n.id===c.resumeId)
      || open.find(n=>c.progress[n.id].step>0 || c.progress[n.id].log.length>0)
      || open.find(n=>n.requires.every(done));
  }
  // Local fallback: build recall tasks from a heading and a span of its paragraph.
  function outline(text,title='我的课程'){
    let groups=[], active;
    const lines=text.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    if(lines[0]?.match(/^#\s/)&&lines.some(s=>/^##+\s/.test(s))) title=lines.shift().slice(2);
    if(lines.some(s=>/^#{1,6}\s/.test(s))){
      for(const line of lines){
        if(/^#{1,6}\s/.test(line)){
          active={name:line.replace(/^#+\s+(\d+[.、]\s*)?/,'').trim(),body:''};
          groups.push(active);
        } else if(active) active.body+=line;
      }
    } else {
      for(const line of lines){
        const parts=line.match(/^(.{1,20}?)(?:[：:]|是指|是|指)(.+)$/u);
        if(parts) groups.push({name:parts[1].trim(),body:parts[2].trim()});
        else if(line.length>=6) groups.push({name:line.slice(0,4),body:line.slice(4)});
      }
    }
    groups=groups.filter(g=>g.name&&g.body.length>=2);
    if(!groups.length || groups.length>16) throw Error('请提供 1–16 个有正文的小节，或每行写“术语：定义”。');
    const nodes=groups.map(({name,body},i)=>{
      const fact=body.slice(0,400).replace(/[。.!！\s]+$/,'');
      const token=fact.split(/[，。；、,\s]+/).filter(Boolean).pop()?.slice(-4);
      if(!token) throw Error('请补充小节正文');
      return {id:'unit'+i,title:name.slice(0,60),source:'导入笔记 · 第 '+(i+1)+' 节',excerpt:body.slice(0,1600),requires:[],
        steps:[
          {q:'根据笔记，这段话对应的标题或术语是什么？\n'+fact.replaceAll(name,'____'),answers:[name],
           hint:'标题共 '+name.length+' 个字符，可查看教材原文。',why:'这段笔记属于「'+name+'」。'},
          {q:'请补全原文末尾的 '+token.length+' 个字符。\n'+fact.slice(0,-token.length)+'____',answers:[token],
           hint:'回到原文，注意最后一个短语。',why:fact+'。'}]};
    });
    return validate({title:title.trim().slice(0,100)||'导入笔记',nodes,outline:true});
  }
  return {validate,matches,suggest,outline};
})();
if(typeof module!=='undefined') module.exports=Core;
