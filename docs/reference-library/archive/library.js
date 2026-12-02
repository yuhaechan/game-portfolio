const refs=JSON.parse(document.getElementById('reference-data').textContent);
const grid=document.getElementById('grid'),viewer=document.getElementById('viewer');
const params=new URLSearchParams(location.search);
let selected=new Set(),filter=({motion:'스크롤 연출',gallery:'작품·소개 연출',new:'추가 자료'}[params.get('filter')]||'전체'),section='전체',motion='전체',query='',current=0,opener=null;
const storageKey='portfolio-reference-picks-v1';
try{const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(saved))selected=new Set(saved.filter(id=>refs.some(r=>r.id===id)));}catch{}
const num=n=>String(n).padStart(2,'0');
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const visible=()=>refs.filter(r=>(filter==='전체'||(filter==='선택'?selected.has(r.id):r.tags.includes(filter)))&&(section==='전체'||r.sections.includes(section))&&(motion==='전체'||r.motions.includes(motion))&&(!query||[r.id,r.name,r.kind,r.take,r.limit,...r.sections,...r.motions].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase())));
function render(){
  const items=visible();
  grid.innerHTML=items.map(r=>`<article class="ref" id="ref-${r.id}"><button class="picture" type="button" data-open="${r.id}" aria-label="${num(r.id)} ${escape(r.name)} 크게 보기"><img src="images/${r.image}" alt="${escape(r.name)} 관찰 화면" width="1280" height="800"><span class="num">${num(r.id)}</span>${r.video?'<span class="motion-badge">제작자 영상</span>':''}</button><div class="title-row"><h2>${escape(r.name)}</h2><button type="button" class="pick" data-pick="${r.id}" aria-pressed="${selected.has(r.id)}" aria-label="${num(r.id)} ${escape(r.name)} ${selected.has(r.id)?'선택 해제':'선택'}">${selected.has(r.id)?'선택됨':'마음에 듦'}</button></div><p class="kind">${escape(r.kind)}</p><p class="classification">${escape(r.sections.join(' · '))} / ${escape(r.motions.join(' · '))}</p><p class="desc"><strong>응용 제안</strong> ${escape(r.take)}</p><p class="desc limit"><strong>주의할 점</strong> ${escape(r.limit)}</p><a class="source" href="${r.url}" target="_blank" rel="noopener noreferrer">원본 사이트·데모 보기</a><p class="note">${escape(r.note)}</p></article>`).join('')||'<p class="empty">조건에 맞는 자료가 없습니다. 검색어나 필터를 줄여 보세요.</p>';
  document.getElementById('result-count').textContent=items.length+' / '+refs.length+'개 자료';
  document.getElementById('selection').textContent=selected.size?'선택한 번호: '+[...selected].sort((a,b)=>a-b).map(num).join(', '):'선택한 번호 없음';
}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify([...selected]));}catch{document.getElementById('save-status').textContent='브라우저 저장이 제한됩니다. 내 선택 저장으로 파일을 보관해 주세요.';}}
function toggle(id){selected.has(id)?selected.delete(id):selected.add(id);persist();render();}
function stopVideo(){const v=document.getElementById('motion-video');v.pause();v.removeAttribute('src');v.load();}
function show(id){
  stopVideo();current=id;
  const r=refs.find(r=>r.id===id),items=visible(),index=items.findIndex(r=>r.id===id),image=document.getElementById('viewer-image');
  document.getElementById('viewer-title').textContent=num(r.id)+' · '+r.name;
  image.src='images/'+r.image;image.alt=r.name+' 관찰 화면';image.hidden=false;
  document.getElementById('step-label').textContent='';
  document.getElementById('motion-panel').hidden=!r.video;
  if(r.video){
    const video=document.getElementById('motion-video');video.src=r.video;video.poster='images/'+r.image;
    document.getElementById('motion-article').href=r.article||r.url;
    document.getElementById('video-error').textContent='';
    document.getElementById('flow').innerHTML=(r.flow||[]).map((f,i)=>`<button type="button" data-step="${i}" aria-pressed="false"><img src="images/${f.image}" alt="${escape(f.title)}"><span>${i+1}. ${escape(f.title)}</span></button>`).join('');
    image.hidden=true;
  }
  document.getElementById('viewer-take').textContent='응용 제안: '+r.take;
  document.getElementById('viewer-limit').textContent='주의할 점: '+r.limit;
  document.getElementById('viewer-note').textContent=r.note+' / 자료 확인일 '+r.reviewedAt;
  document.getElementById('viewer-source').href=r.url;
  document.getElementById('viewer-source').textContent='원본 사이트·데모';
  document.getElementById('viewer-pick').setAttribute('aria-pressed',String(selected.has(id)));
  document.getElementById('viewer-pick').textContent=selected.has(id)?'선택됨':'마음에 듦';
  document.getElementById('page').textContent=(index+1)+' / '+items.length;
  document.getElementById('prev').disabled=index<=0;document.getElementById('next').disabled=index>=items.length-1;
  if(!viewer.open)viewer.showModal();viewer.scrollTop=0;
}
function move(step){const items=visible(),index=items.findIndex(r=>r.id===current),next=items[index+step];if(next)show(next.id);}
function closeViewer(){stopVideo();viewer.close();}
document.getElementById('play-motion').addEventListener('click',()=>{document.getElementById('motion-video').play().catch(()=>{document.getElementById('video-error').textContent='원본 영상에 연결하지 못했습니다. 아래 캡처나 제작자 설명을 확인해 주세요.';});});
document.getElementById('motion-video').addEventListener('error',()=>{if(document.getElementById('motion-video').getAttribute('src'))document.getElementById('video-error').textContent='원본 영상에 연결하지 못했습니다. 저장된 캡처와 메모는 계속 볼 수 있습니다.';});
document.getElementById('flow').addEventListener('click',e=>{const b=e.target.closest('[data-step]');if(!b)return;const r=refs.find(r=>r.id===current),f=r.flow[Number(b.dataset.step)],img=document.getElementById('viewer-image');img.src='images/'+f.image;img.alt=f.title;img.hidden=false;document.getElementById('step-label').textContent=f.title;document.querySelectorAll('[data-step]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));img.scrollIntoView({block:'nearest'});});
grid.addEventListener('click',e=>{const open=e.target.closest('[data-open]'),pick=e.target.closest('[data-pick]');if(open){opener=Number(open.dataset.open);show(opener);}if(pick){const id=Number(pick.dataset.pick);toggle(id);grid.querySelector(`[data-pick="${id}"]`)?.focus();}});
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));render();}));
document.getElementById('reference-search').addEventListener('input',e=>{query=e.target.value.trim();render();});
document.getElementById('section-filter').addEventListener('change',e=>{section=e.target.value;render();});
document.getElementById('motion-filter').addEventListener('change',e=>{motion=e.target.value;render();});
document.getElementById('reset-filters').addEventListener('click',()=>{filter='전체';section='전체';motion='전체';query='';document.getElementById('reference-search').value='';document.getElementById('section-filter').value='전체';document.getElementById('motion-filter').value='전체';document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter==='전체')));render();});
document.getElementById('export-picks').addEventListener('click',()=>{const data={format:storageKey,ids:[...selected].sort((a,b)=>a-b)};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='reference-picks.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);document.getElementById('save-status').textContent='선택 번호 파일을 저장했습니다. 다른 브라우저에서 선택 불러오기로 복원할 수 있습니다.';});
document.getElementById('import-picks').addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>100000)throw new Error();const data=JSON.parse(await file.text());if(data.format!==storageKey||!Array.isArray(data.ids))throw new Error();const ids=data.ids.filter(id=>Number.isInteger(id)&&refs.some(r=>r.id===id));ids.forEach(id=>selected.add(id));persist();render();document.getElementById('save-status').textContent=ids.length+'개 선택을 불러왔습니다. 기존 선택도 유지했습니다.';}catch{document.getElementById('save-status').textContent='선택 파일 형식을 확인해 주세요. 내 선택 저장으로 만든 JSON 파일을 사용할 수 있습니다.';}finally{e.target.value='';}});
document.getElementById('close-viewer').addEventListener('click',closeViewer);
document.getElementById('prev').addEventListener('click',()=>move(-1));document.getElementById('next').addEventListener('click',()=>move(1));
document.getElementById('viewer-pick').addEventListener('click',()=>{toggle(current);if(!visible().some(r=>r.id===current))closeViewer();else show(current);});
viewer.addEventListener('click',e=>{if(e.target===viewer){const rect=viewer.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeViewer();}});
viewer.addEventListener('close',()=>{stopVideo();if(opener)grid.querySelector(`[data-open="${opener}"]`)?.focus();});
viewer.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();move(1);}if(e.key==='ArrowLeft'){e.preventDefault();move(-1);}});
document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));render();
