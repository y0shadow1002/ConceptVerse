'use strict';
const $=s=>document.querySelector(s);
const make=(tag,cls='',text='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
const icons={
 orbit:'M20 12a8 8 0 1 1-8-8 M17 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
 bars:'M4 20V9m8 11V4m8 16v-7',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01',
 upload:'M3 15v5h18v-5M12 16V3M6 9l6-6 6 6',minus:'M5 12h14',plus:'M5 12h14M12 5v14',fit:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 settings:'M3 7h4m4 0h10M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M3 17h10m4 0h4m-8 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 send:'M12 20V4m-7 7 7-7 7 7',close:'M6 6l12 12M18 6 6 18',book:'M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1zM12 6v14',
 bulb:'M9 18h6m-5 3h4M9 15C9 13 5 12 5 8a7 7 0 1 1 14 0c0 4-4 5-4 7z',down:'M3 15v5h18v-5M12 3v12m-5-5 5 5 5-5',
 arrow:'M4 12h16m-6-6 6 6-6 6',check:'M5 12l4 4L19 6'
};
function icon(button,name){
  if(!icons[name])return;
  button.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>');
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
function button(text,action,symbol,cls='outline'){
  const el=make('button',cls,text);icon(el,symbol);el.onclick=action;return el;
}
const dialog=$('dialog'), body=$('#body'), field=$('textarea'), view=$('#viewport');
function modal(title,...items){
  $('h2').textContent=title;body.replaceChildren(...items);dialog.showModal();
}
const para=text=>make('p','',text);
$('#close').onclick=()=>dialog.close();
let timer;
function toast(text){
  const el=$('#toast');el.textContent=text;el.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,4200);
}
const raw=$('#course').textContent;
let signature=0;
for(let i=0;i<raw.length;i++)signature=(Math.imul(signature,31)+raw.charCodeAt(i))|0;
const slot='cv-v1-'+signature;
let course,selected,zoom=1,dx=0,dy=0,drag,live=false,busy=false;
function load(data,id){
  course=Core.validate(data);
  selected=course.nodes.find(n=>n.id===id)||Core.suggest(course)||course.nodes[0];
  zoom=1;dx=dy=0;transform();
}
try{const saved=JSON.parse(localStorage.getItem(slot));load(saved.course,saved.id)}
catch{load(JSON.parse(raw))}
function save(){
  try{localStorage.setItem(slot,JSON.stringify({course,id:selected.id}))}
  catch{toast('浏览器无法保存进度，请导出学习档案。')}
}
const progress=n=>course.progress[n.id], done=n=>progress(n).step===n.steps.length;
function pick(n,scroll=true){
  if(busy)return toast('请等待导师回复。');
  selected=n;save();render();
  if(scroll&&innerWidth<=960)$('#tutor').scrollIntoView({behavior:'smooth'});
}
function random(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function sky(){
  const c=$('#stars'),w=c.width=c.clientWidth*1.5,h=c.height=c.clientHeight*1.5,g=c.getContext('2d'),rand=random(15);
  for(let i=0;i<w*h/1250;i++){
    const x=w*rand(),y=h*rand(),r=rand()**4*1.5+.35;
    g.fillStyle='rgba(199,222,255,'+(.18+.68*rand())+')';g.beginPath();g.arc(x,y,r,0,7);g.fill();
    if(i%75===0){g.fillRect(x-5,y-.5,10,1);g.fillRect(x-.5,y-5,1,10)}
  }
  g.save();g.translate(.5*w,.52*h);g.rotate(-.32);
  for(const a of [.27,.44,.61]){
    g.strokeStyle='#7da9ed20';g.lineWidth=1.1;g.beginPath();g.ellipse(0,0,w*a,h*a*.66,0,0,7);g.stroke();
  }
  g.restore();
}
const hues=[174,211,34,264,193,343,24,237,135];
function planet(i){
  const c=make('canvas');c.width=c.height=320;
  const g=c.getContext('2d'),rand=random(i+777),h=hues[i%hues.length];
  const glow=g.createRadialGradient(160,160,76,160,160,157);
  glow.addColorStop(0,'hsla('+h+',90%,60%,.27)');glow.addColorStop(1,'transparent');
  g.fillStyle=glow;g.fillRect(0,0,320,320);
  g.translate(160,160);g.rotate([-.4,.5,-.36,.25,-.4,.4,-.6,.3][i%8]);
  const ring=(front)=>{
    if(![2,4,7].includes(i%8))return;
    for(let j=100;j<147;j+=2){
      g.beginPath();g.ellipse(0,0,j,j*.23,0,front?0:Math.PI,front?Math.PI:Math.PI*2);
      g.strokeStyle='hsla('+h+',92%,80%,'+((j>117&&j<124)?.08:rand()*.5+.2)+')';g.lineWidth=2;g.stroke();
    }
  };
  ring(false);
  g.save();g.beginPath();g.arc(0,0,83,0,7);g.clip();
  g.fillStyle='hsl('+h+',75%,60%)';g.fillRect(-84,-84,168,168);
  for(let j=-88;j<90;j+=.8){
    g.beginPath();const t=Math.sin(j/16+i)*5;
    g.moveTo(-86,j);g.bezierCurveTo(-25,j+t+14,40,j-t+2,86,j);
    g.strokeStyle='hsla('+(h+Math.sin(j/20)*15)+',90%,'+(52+14*Math.sin(j/10)+12*rand())+'%,.78)';
    g.lineWidth=2+rand()*2;g.stroke();
  }
  if(i%3===0){
    for(let j=0;j<20;j++){
      const x=rand()*156-78,y=rand()*156-78,r=3+rand()*13;
      g.fillStyle='#0a315632';g.beginPath();g.ellipse(x,y,r,r*.77,0,0,7);g.fill();
      g.strokeStyle='#ffffff33';g.lineWidth=1.5;g.beginPath();g.ellipse(x,y,r,r*.77,0,.25,2.7);g.stroke();
    }
  }
  for(let j=0;j<7200;j++){
    g.fillStyle=rand()<.5?'#ffffff27':'#04163223';g.fillRect(rand()*168-84,rand()*168-84,1.2,1.2);
  }
  const light=g.createRadialGradient(-36,-45,1,-34,-44,139);
  [[0,'#fff9'],[.32,'#ffffff22'],[.57,'#0a184322'],[.82,'#040d30c9'],[1,'#07132af0']].forEach(([s,col])=>light.addColorStop(s,col));
  g.fillStyle=light;g.fillRect(-84,-84,168,168);g.restore();
  g.beginPath();g.arc(0,0,82,0,7);g.strokeStyle='#d1ffff45';g.lineWidth=2;g.stroke();ring(true);
  return c;
}
function position(i,N) {
  if(N===8)return [[12,51],[30,26],[49,14],[32,75],[53,49],[62,83],[75,28],[89,57]][i];
  if(N===1)return [50,44];
  const cols=Math.ceil(Math.sqrt(N)),rows=Math.ceil(N/cols),row=Math.floor(i/cols);
  const count=Math.min(cols,N-row*cols);
  return [((row%2?count-1-i%cols:i%cols)+.5)*100/count,(row+.43)*96/rows];
}
function map(){
  const nodes=course.nodes,N=nodes.length,w=view.clientWidth,h=view.clientHeight;
  const total=nodes.filter(done).length;
  $('#title').textContent=course.title;$('#count').textContent=N+' 个知识点';
  const meter=make('meter');meter.max=N;meter.value=total;
  $('#summary').replaceChildren(meter,'已完成 '+total+' / '+N);
  const lines=$('#lines'),box=$('#planets');lines.replaceChildren();box.replaceChildren();
  const points={};
  nodes.forEach((n,i)=>{
    const [x,y]=position(i,N),X=w*x/100,Y=h*y/100;
    points[n.id]=[X,Y];
    const size=Math.max(25,Math.min(w/10,h/5.5,N>10?55:90))*(n===selected?1.09:[.95,.74,.89,.65,1.05,.62,.78,.68][i%8]);
    const el=button('',()=>pick(n),'','planet'+(n===selected?' on':'')+(done(n)?' done':progress(n).log.length?' started':''));
    el.setAttribute('aria-label',n.title);el.setAttribute('aria-pressed',n===selected);
    el.title=n.title;el.style.cssText='left:'+x+'%;top:'+y+'%;width:'+size+'px;height:'+size+'px';
    el.append(planet(i),make('span','label',n.title));
    if(done(n))el.append(make('i','','✓'));
    box.append(el);
    for(const key of n.requires){
      const [a,b]=points[key],active=n===selected||key===selected.id;
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d','M'+a+','+b+' Q'+((X+a)/2+10)+','+((Y+b)/2-18)+' '+X+','+Y);
      path.setAttribute('fill','none');path.setAttribute('stroke',active?'#73dcca':'#8da7d5a8');
      path.setAttribute('stroke-width',active?1.8:1.3);
      if(!done(nodes.find(v=>v.id===key)))path.setAttribute('stroke-dasharray','5 6');lines.append(path);
    }
  });
}
function transform(){$('#world').style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')'}
$('#plus').onclick=()=>{zoom=Math.min(2.4,zoom+.2);transform()};
$('#minus').onclick=()=>{zoom=Math.max(.6,zoom-.2);transform()};
$('#fit').onclick=()=>{zoom=1;dx=dy=0;transform()};
view.onpointerdown=e=>{if(!e.target.closest('button')){drag=[e.clientX-dx,e.clientY-dy];view.setPointerCapture(e.pointerId)}};
view.onpointermove=e=>{if(drag){dx=e.clientX-drag[0];dy=e.clientY-drag[1];transform()}};
view.onlostpointercapture=()=>drag=null;
window.addEventListener('resize',()=>{sky();map();$('#chat').scrollTop=$('#chat').scrollHeight});
function tutor(){
  const n=selected,p=progress(n),step=n.steps[p.step];
  const topic=$('#topic'),line=make('div','topicline'),track=make('div','track');
  line.append(make('strong','',n.title),make('span','',step?'第 '+(p.step+1)+' / '+n.steps.length+' 步':'已完成 ✓'));
  n.steps.forEach((_,i)=>track.append(make('i',i<p.step?'past':i===p.step?'now':'')));
  const deps=make('div');deps.id='prereq';deps.append(n.requires.length?'先修知识 · ':'学习起点 · 无需先修');
  for(const id of n.requires){
    const prev=course.nodes.find(k=>k.id===id);
    deps.append(button(prev.title+(done(prev)?' ✓':''),()=>pick(prev),'',''));
  }
  topic.replaceChildren(line,track,deps);
  const chat=$('#chat'),actions=$('#actions');chat.replaceChildren();actions.replaceChildren();
  const add=(text,role)=>chat.append(make('div','bubble '+role,text));
  if(!p.log.length) add('从一个小问题开始，试着说说你的判断。','note');
  for(const m of p.log)add(m.text,m.role);
  if(step&&!p.log.some(m=>m.role==='tutor'&&m.text===step.q))add(step.q,'tutor');
  if(!step)add('✓  已完成「'+n.title+'」的全部练习。','note');
  if(busy)add('正在分析你的回答…','note');
  if(step){
    actions.append(button('给点提示',()=>interact(true),'bulb'));
  }else{
    const next=Core.suggest(course);
    actions.append(button(next?'继续 · '+next.title:'查看档案',()=>next?pick(next):historyView(),'arrow','primary'));
  }
  actions.append(button('教材原文',()=>modal(n.title,make('strong','',n.source),para(n.excerpt)),'book'));
  $('#reply').hidden=!step;
  $('#mode').textContent=live?'AI 对话':'离线练习';
  $('#foot').textContent=step?(live?'仅发送当前题目和最近对话 · Enter 发送':'短答案自动核对 · Enter 发送'):'完成记录已写入学习档案';
  field.disabled=busy;
  document.querySelectorAll('#actions button,#reply button,#import,#options').forEach(b=>b.disabled=busy);
  chat.scrollTop=chat.scrollHeight;
}
function render(){field.value='';map();tutor()}
function append(p,role,text){p.log.push({role,text});p.log=p.log.slice(-60)}
async function interact(hint){
  const n=selected,p=progress(n),step=n.steps[p.step],answer=field.value.trim();
  if(!step||busy||(!hint&&!answer))return;
  if(!p.log.some(m=>m.role==='tutor'&&m.text===step.q)) append(p,'tutor',step.q);
  if(!hint){append(p,'user',answer);field.value=''}
  let pass=false,feedback=step.hint;
  if(!hint){
    pass=Core.matches(answer,step.answers);
    feedback=pass?'答对了！'+step.why:'还没有匹配到参考短答案。'+step.hint;
    if(!pass && step.probe && !p.log.some(m=>m.text===step.probe))feedback=step.probe;
    if(live){
      busy=true;tutor();
      try{
        const res=await fetch('/coach',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({title:n.title,excerpt:n.excerpt,step,log:p.log.slice(-6)})});
        if(!res.ok)throw Error();
        const out=await res.json();
        if(typeof out.pass!=='boolean'||!out.feedback)throw Error();
        pass=out.pass;feedback=out.feedback;
      }catch{live=false;toast('AI 服务不可用，本轮已改用离线短答案核对。')}
      finally{busy=false}
    }
  }
  append(p,'tutor',feedback);
  if(pass)p.step++;
  save();map();tutor();
  if(!done(n)&&!hint)field.focus();
}
$('#reply').onsubmit=e=>{e.preventDefault();interact(false)};
field.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();interact(false)}};
function download(){
  const blob=new Blob([JSON.stringify(course,null,2)],{type:'application/json'});
  const a=make('a');a.href=URL.createObjectURL(blob);a.download='study.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function historyView(){
  const rows=course.nodes.map(n=>{
    const p=progress(n),row=button(n.title,()=>{dialog.close();pick(n)},'','logline');
    row.append(make('span','',(done(n)?'✓ 已完成':p.step+' / '+n.steps.length+' 步')+' · '+p.log.filter(m=>m.role==='user').length+' 次作答'));
    return row;
  });
  modal('学习档案',para(course.title+' · 选择知识点查看对话。导出文件包含教材、答案与最近的对话，请妥善保管。'),
    ...rows,button('导出档案',download,'down','primary'),button('重新练习',()=>{
      if(busy)return;
      modal('重新练习',para('这将清空本课程的本地进度，可先导出备份。'),button('导出档案',download,'down'),
        button('确认清空',()=>{course.progress={};load(course);save();dialog.close();render()}));
    }));
}
$('#history').onclick=historyView;
$('#home').onclick=()=>{$('#fit').click();window.scrollTo(0,0)};
function importView(){
  const input=make('input'),notes=make('textarea'),msg=para('');
  notes.rows=5;notes.placeholder='示例：每行一个知识点\n样本空间：所有可能的基本结果组成的集合\n事件：样本空间的子集';
  input.type='file';input.accept='.md,.txt,.json';input.setAttribute('aria-label','选择教材');
  function use(next){
    load(next);live=false;save();render();dialog.close();window.scrollTo(0,0);
  }
  function preview(data){
    const next=Core.validate(data);
    modal('导入预览',make('strong','',next.title+' · '+next.nodes.length+' 个知识点'),
      para(next.nodes.map(n=>n.title).join(' / ')),para('导入后将替换当前本地课程和进度，可以先导出备份。'),
      button('确认导入',()=>use(next),'check','primary'),button('备份当前课程',download,'down'),button('返回',importView));
  }
  modal('导入教材',para('导入 Skill 生成的课程或学习档案（JSON），也可选用 Markdown 小节、TXT 或粘贴笔记。'),
    input,para('离线笔记模式生成标题回忆和填空题。语义先修关系与 PDF 请交给 $conceptverse。'),notes,msg,
    button('生成预览',async()=>{
      try{
        const f=input.files[0];
        if(f?.size>5e6)throw Error('文件超过 5 MB，请按章节拆分。');
        const src=(f?await f.text():notes.value).trim();
        if(!src)throw Error('请先选择文件或粘贴笔记。');
        preview(f?.name.endsWith('.json')||src.startsWith('{')?JSON.parse(src):Core.outline(src,f?.name.replace(/\.[^.]+$/,'')));
      }catch(e){msg.textContent=e.message;msg.style.color='#ffbe98'}
    },'orbit','primary'),button('恢复内置课程',()=>preview(JSON.parse(raw))));
}
$('#import').onclick=importView;
function help(){
  modal('使用说明',make('strong','','01  选择星球'),para('选择任意知识点，沿先修路径学习。拖动空白区域平移，用右下角按钮缩放或居中。'),
    make('strong','','02  回答导师'),para('离线模式核对简短答案，如 6 或 1/2。长推理可以导出档案，交给 $socratic 分析。提示不计为通过。'),
    make('strong','','03  保存进度'),para('进度优先存于此浏览器。更换设备或导入新课前，在学习档案中导出 JSON。每个节点保留最近 60 条消息。'),
    button('导师设置',options,'settings'));
}
function options(){
  modal('导师设置',para('当前模式 · '+(live?'AI 对话':'离线练习')),
    para('离线模式无需联网。也可以导出学习档案，在支持 Skill 的助手中输入以下指令。'),
    make('strong','','$socratic 请读 study.json，从 '+selected.id+' 继续辅导我。'),
    para('网页 AI 模式需要本地运行 server.py 并配置模型。启用后，提交回答会将当前知识点摘录、题目、参考答案及最近 6 条消息发送给配置的模型。'),
    button(live?'切换离线练习':'启用 AI 对话',async()=>{
      if(live){live=false;dialog.close();tutor();return}
      try{
        if(location.protocol!=='http:'||location.hostname!=='127.0.0.1')throw Error();
        if(!(await (await fetch('/ready')).json()).ready)throw Error();
        live=true;dialog.close();tutor();
      }catch{modal('尚未连接模型',para('请按 README 配置环境变量，启动 python server.py，再访问终端显示的本地地址。双击打开的 HTML 支持离线练习。'),button('返回',options))}
    },'settings','primary'),button('导出档案',download,'down'),button('使用说明',help,'help'));
}
$('#help').onclick=help;$('#options').onclick=options;
sky();render();
