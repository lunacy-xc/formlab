/* The URL fragment stays in the browser. Both payloads are authenticated before use. */
(() => {
  'use strict';
  const base={revision:'7f31bf047d15',size:32444252,sha256:'7f31bf047d15bafdb207a8803db0bfbc4c5503c0a7516665b92c3146ed1b81df'};
  const delta={"size":1448224,"sha256":"58bbf8c40b2b062f6a67928e9f24ecc4ba6b8a0b84e865d3a4bf5145acd64f02","revision":"58bbf8c40b2b","clear":46110146}; // GENERATED PATCH
  const size=737280;
  const $=id=>document.getElementById(id);
  const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
  async function load(signal,progress,manifest=base){
    const {size:length,revision,sha256:checksum}=manifest;
    const bytes=new Uint8Array(length);
    let next=0,total=0;
    async function worker(){
      while(next*size<length&&!signal.aborted){
        const i=next++,start=i*size,count=Math.min(size,length-start);
        for(let attempt=1;attempt<=3;attempt++){
          try{
            const r=await fetch('./pack-'+revision+'-'+i+'.bin',{signal,referrerPolicy:'no-referrer',credentials:'omit',redirect:'error',cache:attempt>1?'reload':'default'});
            if(!r.ok)throw Error('unavailable');
            const part=new Uint8Array(await r.arrayBuffer());
            if(part.length!==count)throw Error('incomplete');
            bytes.set(part,start);total+=count;
            progress(total);
            break
          }catch(e){
            if(attempt===3||signal.aborted)throw e;
            await new Promise(resolve=>setTimeout(resolve,attempt*650))
          }
        }
      }
    }
    await Promise.all(Array.from({length:5},worker));
    if(signal.aborted||await digest(bytes)!==checksum)throw Error('incomplete');
    return bytes
  }
  async function decrypt(token,bytes){
    if(!/^[A-Za-z0-9_-]{43}$/.test(token))throw Error('link');
    const raw=Uint8Array.from(atob(token.replace(/-/g,'+').replace(/_/g,'/')+'='),ch=>ch.charCodeAt(0));
    const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
    raw.fill(0);
    const gz=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),tagLength:128},key,bytes.subarray(12));
    const decoded=new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(decoded).arrayBuffer()
  }
  // FLD1 contains literal bytes and slices from the original document.
  // Reconstruct in bytes, as a patch boundary may fall inside a UTF-8 character.
  function assemble(original,patch,expectedLength){
    const old=new Uint8Array(original), bytes=new Uint8Array(patch), view=new DataView(patch);
    let cursor=0,written=0;
    const read=()=>{const n=view.getUint32(cursor,true);cursor+=4;return n};
    if(read()!==0x31444c46||read()!==expectedLength)throw Error('patch header');
    const result=new Uint8Array(expectedLength);
    while(cursor<bytes.length){
      const offset=read(),count=read(),literal=offset===0xffffffff;
      const from=literal?cursor:offset,source=literal?bytes:old;
      if(!count||from+count>source.length||written+count>expectedLength)throw Error('patch bounds');
      result.set(source.subarray(from,from+count),written);
      if(literal)cursor+=count;
      written+=count;
    }
    if(written!==expectedLength)throw Error('incomplete patch');
    return result.buffer
  }
  async function restore(token,signal,update){
    const total=base.size+(delta?.size||0), received=[0,0];
    async function fetchPart(manifest,i){
      const bytes=await load(signal,count=>{
        received[i]=count;
        update(Math.floor(100*(received[0]+received[1])/total),Math.ceil(total/1000000))
      },manifest);
      if(signal.aborted)throw Error('cancelled');
      return decrypt(token,bytes)
    }
    if(!delta)return fetchPart(base,0);
    const [original,patch]=await Promise.all([fetchPart(base,0),fetchPart(delta,1)]);
    if(signal.aborted)throw Error('cancelled');
    return assemble(original,patch,delta.clear)
  }
  function getToken(){
    const fragment=location.hash;
    if(!fragment.startsWith('#unlock='))return '';
    history.replaceState(null,'',location.pathname+location.search);
    return fragment.slice(8)||'invalid'
  }
  let first=getToken();
  window.startFormLabAccess=(launch)=>{
    let pending,run=0;
    async function unlock(token){
      if(!token)return;
      const id=++run;
      pending?.abort();
      const ctl=pending=new AbortController();
      const modal=$('dialog'),note=$('message'),bar=$('download'),retry=$('again');
      $('how').hidden=true;$('personal').hidden=false;
      $('dialog-title').textContent='正在打开个人版';
      $('instructions').hidden=$('drop').hidden=retry.hidden=true;
      bar.hidden=false;bar.value=0;
      note.textContent='正在准备加密文件…';
      if(!modal.open)modal.showModal();
      try{
        if(!/^[A-Za-z0-9_-]{43}$/.test(token))throw Error('link');
        if(!globalThis.crypto?.subtle||!globalThis.DecompressionStream)throw Error('unsupported');
        const data=await restore(token,ctl.signal,(pct,mb)=>{
          if(id!==run)return;
          bar.value=pct;note.textContent=pct===100?'正在校验并打开个人版…':'载入加密文件　'+pct+'%　·　约 '+mb+' MB';
        });
        if(id!==run||ctl.signal.aborted)return;
        await launch(data,ctl.signal)
      }catch(e){
        if(id!==run||ctl.signal.aborted)return;
        ctl.abort();pending=null;
        bar.hidden=true;$('dialog-title').textContent='个人版仍处于锁定状态';
        if(e.name==='OperationError'||e.message==='link'){
          note.textContent='专属链接不完整或与当前版本不匹配。请从本机专属入口重新打开。';
        }else if(e.message==='unsupported'){
          note.textContent='请在新版 Safari、Chrome 或 Edge 中打开完整专属链接。';
        }else{
          note.textContent='加密文件未能完整载入。请确认网络连接后重试。';
          retry.hidden=false;retry.onclick=()=>unlock(token);
        }
      }
    }
    $('dialog').addEventListener('close',()=>{
      run++;pending?.abort();pending=null;$('again').onclick=null;
      $('again').hidden=$('download').hidden=true;
      $('drop').hidden=$('instructions').hidden=false;
      $('message').textContent='本机文件不会上传。刷新页面会重新锁定个人版。';
    });
    addEventListener('hashchange',()=>unlock(getToken()));
    unlock(first);first=''
  };
})();
