'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stages=['Pilot planned','Meeting pending','Technical review','Action needed','Proposal follow-up','Awaiting reply','Nurture','Paid pilot'];
const key='lythe-crm-v2';
let leads=structuredClone(window.INITIAL_LEADS), selected=null;
function validData(v){return Array.isArray(v)&&v.length>0&&v.length<=500&&new Set(v.map(x=>x.id)).size===v.length&&v.every(x=>x&&Number.isInteger(x.id)&&x.id>0&&['name','segment','contact','update','next','due','insight','blocker','owner','goal','updated'].every(k=>typeof x[k]==='string'&&x[k].length<20000)&&stages.includes(x.stage)&&(!x.due||/^\d{4}-\d{2}-\d{2}$/.test(x.due))&&(x.value===null||(Number.isFinite(x.value)&&x.value>=0))&&(x.thread===null||/^[a-f0-9-]{36}$/.test(x.thread))&&['proposalSent','demoSent'].every(k=>x[k]===undefined||typeof x[k]==='boolean'));}
function migrateLegacy(saved){
  return window.INITIAL_LEADS.map(seed=>{
    const old=saved.find(l=>l.id===seed.id);
    if(!old)return structuredClone(seed);
    const merged={...seed,...old,due:seed.due,owner:'Rajvee',proposalSent:old.proposalSent??false,demoSent:old.demoSent??false};
    if([1,4,5,6].includes(seed.id)){merged.update=seed.update;merged.updated=seed.updated;}
    if(seed.id===1)merged.value=75000;
    return merged;
  });
}
try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(validData(saved)){leads=localStorage.getItem('lythe-crm-revision')==='20261129b'?saved:migrateLegacy(saved);localStorage.setItem(key,JSON.stringify(leads));}
  else if(localStorage.getItem(key)===null){
    const legacy=JSON.parse(localStorage.getItem('lythe-crm-v1'));
    if(validData(legacy))leads=migrateLegacy(legacy);
    localStorage.setItem(key,JSON.stringify(leads));
  }
  localStorage.setItem('lythe-crm-revision','20261129b');
}catch{}
leads.forEach(l=>{l.proposalSent??=false;l.demoSent??=false;});
function toast(t){$('#toast').textContent=t;$('#toast').style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('#toast').style.display='none',3500)}
function save(){try{localStorage.setItem(key,JSON.stringify(leads));return true;}catch{toast('Browser storage unavailable. Export data to keep your changes.');return false;}}
function date(s){if(!s)return 'No target';return new Date(s+'T12:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short'});}
function showView(view){if(!['overview','pipeline'].includes(view))view='pipeline';$$('.view').forEach(e=>e.hidden=e.id!==view);$$('nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('#crumb').textContent={overview:'Overview',pipeline:'Companies'}[view];history.replaceState(null,'','#'+view);window.scrollTo({top:0});}
function render(){
const active=leads.filter(l=>l.stage!=='Nurture'), paid=leads.filter(l=>l.stage==='Paid pilot').length, planned=leads.filter(l=>l.stage==='Pilot planned').length;
$('#metrics').innerHTML=[['Companies in view',leads.length,`${active.length} active · ${leads.length-active.length} nurture`],['Paid pilots',paid,'Confirmed paid stage'],['Pilots planned',planned,'Commercial acceptance pending'],['Pilot fee in discussion','₹'+leads.filter(l=>l.stage==='Pilot planned').reduce((s,l)=>s+(l.value||0),0).toLocaleString('en-IN'),'Known offers only · not revenue']].map(([a,b,c])=>`<div class="metric"><div class="metric-label">${esc(a)}</div><strong>${esc(b)}</strong><small>${esc(c)}</small></div>`).join('');
$('.sidebar nav b').textContent=leads.length;
$('#next-moves').innerHTML=leads.filter(l=>l.stage!=='Nurture'&&l.due).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,4).map(l=>`<button class="move" data-open="${l.id}"><span class="move-num">${esc(l.name.split(' ').map(s=>s[0]).slice(0,2).join(''))}</span><span class="move-copy"><strong>${esc(l.name)}</strong><small>${esc(l.next)}</small></span><span class="move-date">${date(l.due)}</span></button>`).join('');
const groups=[['Pilot stage',leads.filter(l=>l.stage==='Pilot planned'||l.stage==='Paid pilot').length,'pilot'],['In discussion',leads.filter(l=>['Meeting pending','Technical review','Proposal follow-up'].includes(l.stage)).length,'discussion'],['Action needed',leads.filter(l=>l.stage==='Action needed').length,'Action needed'],['Awaiting reply',leads.filter(l=>l.stage==='Awaiting reply').length,'Awaiting reply'],['Nurture',leads.filter(l=>l.stage==='Nurture').length,'Nurture']];
$('#stage-map').innerHTML=groups.map(([label,count,filter])=>`<div class="stage-cell" role="button" tabindex="0" data-filter="${filter}" aria-label="View ${esc(label)} companies"><span>${label}</span><strong>${count.toString().padStart(2,'0')}</strong><i style="width:${Math.max(5,count/leads.length*100)}%"></i></div>`).join('');
const hos=leads.find(l=>l.name==='House of Surya');
if(hos){$('.spotlight .badge').textContent=hos.stage;$('.spot-numbers strong').textContent=hos.value===null?'Not set':'₹'+hos.value.toLocaleString('en-IN');}
renderTable();
}
function renderTable(){const term=$('#search').value.toLowerCase(),filter=$('#filter').value;const filtered=leads.filter(l=>(!filter||(filter==='pilot'?['Pilot planned','Paid pilot'].includes(l.stage):filter==='discussion'?['Meeting pending','Technical review','Proposal follow-up'].includes(l.stage):l.stage===filter))&&[l.name,l.contact,l.update,l.insight].join(' ').toLowerCase().includes(term));$('#lead-table').innerHTML=filtered.map(l=>`<tr><td data-label="Company"><button class="company-link" data-open="${l.id}">${esc(l.name)}</button><small>${esc(l.segment)}</small></td><td data-label="Progress"><span class="badge ${['Pilot planned','Paid pilot'].includes(l.stage)?'green':''}">${esc(l.stage)}</span><small>Goal: ${esc(l.goal)}</small></td><td data-label="Latest update">${esc(l.update)}<small>Updated ${date(l.updated)}</small></td><td data-label="Next bump">${date(l.due)}<small>${l.due?'Next follow-up':'Not scheduled'}</small></td><td data-label="POC">${esc(l.owner)}</td><td class="sent-cell"><label><span class="mobile-label">Proposal sent</span><input type="checkbox" data-sent="proposalSent" data-id="${l.id}" aria-label="Proposal sent for ${esc(l.name)}" ${l.proposalSent?'checked':''}></label></td><td class="sent-cell"><label><span class="mobile-label">Demo sent</span><input type="checkbox" data-sent="demoSent" data-id="${l.id}" aria-label="Demo sent for ${esc(l.name)}" ${l.demoSent?'checked':''}></label></td></tr>`).join('');$('#empty').hidden=filtered.length>0;}
$('#filter').innerHTML+='<option value="discussion">In discussion</option><option value="pilot">Pilot stages</option>'+stages.map(s=>`<option>${s}</option>`).join('');
function openLead(id){const l=leads.find(l=>l.id===Number(id));if(!l)return;selected=l.id;$('#detail-content').innerHTML=`<h2>${esc(l.name)}</h2><p>${esc(l.segment)} · ${esc(l.contact)}</p><div class="detail-meta"><span class="badge">Goal: ${esc(l.goal)}</span><span class="badge green">${esc(l.stage)}</span></div><h3>LATEST UPDATE</h3><p>${esc(l.update)}</p><h3>WHY THIS MATTERS TO THEM</h3><p>${esc(l.insight)}</p><h3>WHAT NEEDS RESOLVING</h3><p>${esc(l.blocker)}</p><p class="subtle">Source: founder updates through 29 November 2026${l.thread?' + company chat context':''}. Internal notes; not independently verified.</p>${l.thread?`<details class="source-link"><summary>Source reference</summary><p>Company context chat · ${esc(l.name)}<br>Chat ID: ${esc(l.thread)}</p></details>`:''}<form id="edit-form"><div class="form-grid"><label>Stage<select name="stage">${stages.map(s=>`<option ${s===l.stage?'selected':''}>${s}</option>`).join('')}</select></label><label>POC<input name="owner" required maxlength="100" value="${esc(l.owner)}"></label><label>Next bump date<input name="due" type="date" value="${esc(l.due)}"></label><label>Pilot fee (INR)<input name="value" type="number" min="0" step="1" placeholder="Not set" value="${l.value??''}"></label><label class="wide">Latest update<textarea name="update" required maxlength="5000">${esc(l.update)}</textarea></label><label class="wide">Next action<textarea name="next" required maxlength="2000">${esc(l.next)}</textarea></label></div><p class="subtle">Edits save in this browser only. Export data to transfer them.</p><div class="form-actions"><button class="button light" type="submit">Save changes</button><button class="button quiet" type="button" id="cancel-edit">Cancel</button></div></form>`;$('#detail').showModal();$('#edit-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);Object.assign(l,{stage:f.get('stage'),owner:f.get('owner').trim(),due:f.get('due'),value:f.get('value')===''?null:Number(f.get('value')),update:f.get('update').trim(),next:f.get('next').trim(),updated:new Date().toISOString().slice(0,10)});const ok=save();render();$('#detail').close();if(ok)toast('Account updated in this browser');});$('#cancel-edit').onclick=()=>$('#detail').close();}
document.addEventListener('click',e=>{const v=e.target.closest('[data-view]');if(v)showView(v.dataset.view);const o=e.target.closest('[data-open]');if(o)openLead(o.dataset.open);const f=e.target.closest('[data-filter]');if(f){$('#filter').value=f.dataset.filter;renderTable();showView('pipeline');}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-filter]')){e.preventDefault();e.target.click();}});
$('#close-detail').onclick=()=>$('#detail').close();$('#detail').addEventListener('click',e=>{if(e.target===$('#detail')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
$('#search').oninput=renderTable;$('#filter').onchange=renderTable;
$('#export').onclick=()=>{const blob=new Blob([JSON.stringify({version:2,exportedAt:new Date().toISOString(),leads},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='lythe-crm-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Exported your current pipeline');};
$('#import-button').onclick=()=>$('#import-file').click();$('#import-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>5000000)throw Error();const data=JSON.parse(await file.text());if(![1,2].includes(data.version)||!validData(data.leads))throw Error();if(!confirm(`Replace this browser’s ${leads.length} accounts with ${data.leads.length} accounts from the file? Export first if you need a backup.`))return;leads=data.version===1?migrateLegacy(data.leads):data.leads;leads.forEach(l=>{l.proposalSent??=false;l.demoSent??=false;});save();render();toast('Imported pipeline data');}catch{toast('Import failed. Use a valid Lythe CRM JSON export.');}finally{e.target.value='';}};
document.addEventListener('change',e=>{
 const field=e.target.dataset.sent;
 if(!['proposalSent','demoSent'].includes(field))return;
 const lead=leads.find(l=>l.id===Number(e.target.dataset.id));
 if(!lead)return;
 lead[field]=e.target.checked;
 if(save())toast(`${field==='proposalSent'?'Proposal':'Demo'} ${lead[field]?'marked sent':'marked unconfirmed'} for ${lead.name}`);
});
window.addEventListener('hashchange',()=>showView(location.hash.slice(1)));
render();showView(location.hash.slice(1));
