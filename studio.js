(() => {
'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const button=(el,active)=>el.setAttribute('aria-pressed',String(active));
const setFill=el=>el.style.setProperty('--progress',100*(el.value-el.min)/(el.max-el.min)+'%');
const directions=all('[data-yaw]'),presets=all('[data-preset]');
const defaults={yaw:-59,pitch:0,shoulder:0,lean:0,wire:38,zoom:false};
const opts={...defaults,pitch:-8};
const sliders=[
 ['pitch','头部俯仰',-12,12,'低头','抬头'],
 ['shoulder','双肩位置',-12,12,'上提','下放'],
 ['lean','上身倾斜',-7,7,'后倾','前倾'],
 ['wire','模型网格',0,100,'隐藏','清晰']
];
const preset={pitch:-8,shoulder:7,lean:4};
const notes={
 pitch:['下巴和颈部','找一个与眼睛等高的点，放松下巴，平视 3 秒。','同侧复拍，看看下巴是否少了上扬，颈部能否保持放松。','侧面近看',-90,true],
 shoulder:['肩线和手臂','自然呼气，让双臂垂下，别用力压肩。','从背面比较肩缝的位置，看看双臂能否轻松垂在身侧。','看背面',180,false],
 lean:['上身和腰部','在舒适范围内微微前倾，再慢慢站回原位。','看侧面肩膀相对腰部的位置，选呼吸更轻松的站姿。','侧面全景',90,false],
 wire:['肩颈轮廓','调高网格看细节，再把网格拉回零。','在同一角度比较轮廓，留意颈部与肩膀的衔接。','放大肩颈',null,true]
};
let a,b,focus='pitch',held=false,frame=0,spin=0,drag=null,dead=false;
const stage=$('#stage'),hold=$('#hold'),dialog=$('#dialog');
function fail(){ $('.fail').hidden=false;stop() }
function request(){if(!dead&&!frame)frame=requestAnimationFrame(draw)}
function draw(){
 frame=0;
 if($('#studio').hidden||dead)return;
 const view={yaw:opts.yaw,zoom:opts.zoom,wire:opts.wire/100};
 if(!$('.pane').hidden)a?.draw(view);
 b?.draw(held?view:{...opts,...view});
 $('#after-label').textContent=held?'初始姿态':'调整预览';
 $('#yaw').value=opts.yaw;setFill($('#yaw'));
 $('#deg').textContent=Math.round(opts.yaw)+'°';
 directions.forEach(el=>button(el,Math.abs(Math.sin((opts.yaw-el.dataset.yaw)*Math.PI/360))<.02));
}
function update(){
 for(const [key] of sliders){
   const el=$('#'+key),v=opts[key];
   el.value=v;setFill(el);
   const text=key==='wire'?v+'%':v===0?'原位':key==='shoulder'?(v>0?'下放 ':'上提 ')+Math.abs(v)+' 格':(v>0?'+':'')+v+'°';
   $('#out-'+key).textContent=text;
   el.setAttribute('aria-valuetext',text);
 }
 presets.forEach(el=>button(el,Object.keys(preset).every(k=>opts[k]===(el.dataset.preset===k?preset[k]:0))));
 const tip=$('.tip');
 if(tip.dataset.topic!==focus){
   const [heading,action,goal,view]=notes[focus];
   tip.dataset.topic=focus;
   $('#hint').textContent=heading;$('#detail').textContent=action;
   $('#goal').textContent=goal;$('#inspect span').textContent=view;
 }
 $('#zoom span').textContent=opts.zoom?'看上身':'看肩颈';button($('#zoom'),opts.zoom);request();
}
for(const [key,title,min,max,low,high] of sliders){
 const el=document.createElement('div');el.className='control';
 el.innerHTML='<label for="'+key+'">'+title+'<output id="out-'+key+'" for="'+key+'"></output></label><div class="row"><small>'+low+'</small><input type="range" min="'+min+'" max="'+max+'" aria-label="'+title+'" id="'+key+'"><small>'+high+'</small></div>';
 $('#sliders').append(el);
 $('#'+key).oninput=e=>{stop();opts[key]=+e.target.value;focus=key;update()};
}
presets.forEach(el=>el.onclick=()=>{
 stop();focus=el.dataset.preset;for(const key in preset)opts[key]=key===focus?preset[key]:0;
 update()
});
function mode(solo){
 button($('#both'),!solo);button($('#solo'),solo);
 $('.pane').hidden=solo;stage.classList.toggle('single',solo);request()
}
$('#both').onclick=()=>mode(false);$('#solo').onclick=()=>mode(true);
$('#zoom').onclick=()=>{opts.zoom=!opts.zoom;update()};
$('#personal-guide').onclick=()=>$('#open').click();
$('#inspect').onclick=()=>{
 const [yaw,zoom]=notes[focus].slice(4);
 stop();if(yaw!==null)angle(yaw);opts.zoom=zoom;update();
 if(stage.getBoundingClientRect().top<0)stage.scrollIntoView({block:'start',behavior:'instant'});
};
$('#reset').onclick=()=>{stop();Object.assign(opts,defaults);focus='pitch';mode(false);update()};
function angle(y){opts.yaw=Math.round(y);request()}
directions.forEach(el=>el.onclick=()=>{stop();angle(+el.dataset.yaw)});
$('#yaw').oninput=e=>{stop();angle(+e.target.value)};
function stop(){
 if(!spin)return;
 cancelAnimationFrame(spin);spin=0;$('#spin span').textContent='环视';
 $('#spin path').setAttribute('d','M7 4l13 8-13 8Z')
}
const wrap=v=>((v+180)%360+360)%360-180;
$('#spin').onclick=()=>{
 if(spin){stop();return}
 const start=performance.now(),yaw=opts.yaw;
 $('#spin span').textContent='暂停';$('#spin path').setAttribute('d','M7 4v16M16 4v16');
 function step(t){const f=Math.min(1,(t-start)/13000);angle(f>=1?yaw:wrap(yaw+360*f));if(f>=1)stop();else spin=requestAnimationFrame(step)}
 spin=requestAnimationFrame(step)
};
stage.onpointerdown=e=>{
 if(drag||e.button!==0)return;
 stop();stage.setPointerCapture(e.pointerId);drag={x:e.clientX,yaw:opts.yaw,id:e.pointerId};
};
stage.onpointermove=e=>{if(drag&&e.pointerId===drag.id)angle(wrap(drag.yaw+(e.clientX-drag.x)*360/stage.clientWidth))};
stage.onlostpointercapture=()=>{drag=null};
function compare(v){held=v;hold.classList.toggle('active',held);request()}
hold.onpointerdown=e=>{e.preventDefault();hold.setPointerCapture(e.pointerId);compare(true)};
hold.onlostpointercapture=hold.onblur=hold.onkeyup=()=>compare(false);
hold.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();compare(true)}};
hold.oncontextmenu=e=>e.preventDefault();
const observer=new ResizeObserver(request);observer.observe(stage);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();compare(false)}});
const key='formlab-public-weekly-v1';let checked=[];
try{const data=JSON.parse(localStorage.getItem(key));if(Array.isArray(data))checked=data.filter(x=>Number.isInteger(x)&&x>=0&&x<8)}catch{}
const weeks=[
 ['建立基准','在柔和的光线下，自然站立，拍一张正面和一张侧面。','记下镜头高度、拍摄距离和脚下位置，方便下次复拍。'],
 ['试试平视','在眼睛等高处选一个目标，放松站立，轻松看向前方。','从同一侧再拍一张，比较下巴和肩颈的轮廓。'],
 ['放松双肩','自然呼气，让手臂放松垂下，留意肩颈是否自在。','打球后换一件平整的上衣，在同一位置看肩线。'],
 ['对照复拍','用第一周的机位和光线再拍一次，比较自然站姿。','记下最舒服、最容易坚持的一个小变化。']
];
function track(save){
 $('#progress').textContent='已完成 '+checked.length+' / 8 项';$('progress').value=checked.length;
 if(save)try{localStorage.setItem(key,JSON.stringify(checked))}catch{$('#save-status').textContent='浏览器未允许保存，当前记录将在关闭后清除。'}
}
weeks.forEach(([h,...items],i)=>{
 const card=document.createElement('article');
 card.innerHTML='<h3><span>0'+(i+1)+'</span>'+h+'</h3>';
 items.forEach((text,j)=>{
   const id=2*i+j, label=document.createElement('label'),input=document.createElement('input');
   input.type='checkbox';input.checked=checked.includes(id);
   input.onchange=()=>{checked=checked.filter(x=>x!==id);if(input.checked)checked.push(id);track(true)};
   label.append(input,text);card.append(label)
 });$('#weeks').append(card)
});
track(false);
$('#clear').onclick=()=>{if(checked.length&&confirm('清除当前浏览器里的示例计划勾选记录？')){checked=[];all('article input').forEach(el=>el.checked=false);track(true)}};
function route(){
 const plan=location.hash==='#plan';stop();$('#studio').hidden=plan;$('#plan').hidden=!plan;
 all('nav a').forEach(x=>{if((x.hash==='#plan')===plan)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
 window.scrollTo(0,0);request()
}
addEventListener('hashchange',route);
function modal(personal){
 stop();$('#dialog-title').textContent=personal?'打开我的模型':'使用说明';
 $('#how').hidden=personal;$('#personal').hidden=!personal;dialog.showModal()
}
$('#open').onclick=()=>modal(true);$('#help').onclick=()=>modal(false);$('#close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
const msg=$('#message'),drop=$('#drop');
const baseline={size:44165819,sha256:'6d5996908da3cf8d46d657fdb35092e05940c4968c439a98255090aa2e57ec91'};
const latest={"size":46110146,"sha256":"edf42124a4a3b6c963610f494311372b74d992a496e33eca2ad4e98076dbaf00"}; // GENERATED DOCUMENT
const validSize=n=>n===baseline.size||n===latest?.size;
async function launch(data,signal){
 if(!validSize(data.byteLength))throw Error('Wrong file');
 const digest=await crypto.subtle.digest('SHA-256',data);
 const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 const current=latest&&data.byteLength===latest.size&&hash===latest.sha256;
 if(!current&&((signal&&latest)||data.byteLength!==baseline.size||hash!==baseline.sha256))throw Error('Wrong version');
 if(signal?.aborted)return;
 const exit='<button class="circle" style="margin-right:0" title="锁定并返回示例" aria-label="锁定并返回示例" onclick="history.replaceState(null,&quot;&quot;,location.pathname);location.reload()"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg></button>';
 const html=new TextDecoder().decode(data).replace('<div class="personal">',()=>'<div class="personal">'+exit);
 if(!html.startsWith('<!doctype html>')&&!html.startsWith('<!DOCTYPE html>'))throw Error('Type');
 dead=true;stop();cancelAnimationFrame(frame);observer.disconnect();a?.dispose();b?.dispose();
 history.replaceState(null,'',location.pathname+(current?'#focus':'#model'));
 document.open();document.write(html);document.close()
}
async function local(file){
 if(!file)return;
 msg.textContent='正在本机校验文件…';
 try{
   if(!validSize(file.size))throw Error('Wrong file');
   await launch(await file.arrayBuffer())
 }catch{msg.textContent='未能识别文件。请选择配套的 FormLab.html 原文件，不能直接载入照片或 GLB。'}
}
drop.tabIndex=0;drop.setAttribute('role','button');
drop.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();$('#file').click()}};
$('#file').onchange=e=>{local(e.target.files[0]);e.target.value=''};
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');local(e.dataTransfer.files[0])};
try{a=window.FormViewer($('#before'));b=window.FormViewer($('#after'))}catch{fail()}
update();route();
window.startFormLabAccess?.(launch);
})();
