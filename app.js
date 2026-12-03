const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const examples=[{title:'Access to the sales dashboard',need:'Give a new analyst read-only access to the existing dashboard.',benefit:'Allow the analyst to prepare weekly sales updates.',kind:'service',system:'Reporting portal',hours:2,complex:false,risk:false},{title:'Build a sales dashboard',need:'Create a dashboard for regional sales performance using an existing approved data source.',benefit:'Reduce weekly manual report preparation.',kind:'enhancement',system:'Power BI',hours:60,complex:false,risk:false},{title:'Connect order and billing systems',need:'Connect two business systems and change the shared order-to-billing process.',benefit:'Reduce duplicate entry across two departments.',kind:'integration',system:'Order + billing systems',hours:24,complex:true,risk:true}];
const stages=['Basic information','IT service queue','Additional details','IT + CI review','Joint decision','Delivery','Acceptance'];let s;
function start(i){s={...examples[i],id:'DEMO-'+(101+i),step:0,level:null,owner:'Business owner',date:'',status:'Draft',history:[],details:{},checks:{},decision:'',source:'rules',thinking:false,question:'',reason:'',lane:'it',endorse:{it:false,ci:false}};document.querySelectorAll('[data-case]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.case)===i));render()}
function field(key,label,value,type='text'){return `<label class="field"><span>${label}</span>${type==='textarea'?`<textarea data-field="${key}">${esc(value)}</textarea>`:`<input data-field="${key}" type="${type}" value="${esc(value)}">`}</label>`}
function check(key,label){return `<label class="check"><input type="checkbox" data-check="${key}" ${s.checks[key]?'checked':''}><span>${label}</span></label>`}
function log(t){s.history.push(t)}
function recommendation(){
 const t=(s.title+' '+s.need).toLowerCase();
 if(/integrat|connect.*system|cross.system|multi.system|company.wide|transform|major.*process/.test(t)){s.subtype='project';s.reason='Cross-system or major process impact requires project details before review.';return 'L3'}
 if(/access|permission|reset|existing service/.test(t)&&!/build|create|new dashboard|automat/.test(t)){s.subtype='service';s.reason='An existing service can be routed directly to IT without a project questionnaire.';return 'L1'}
 if(/automat|workflow|approval flow/.test(t)){s.subtype='automation';s.reason='A bounded workflow enhancement needs process details for IT and CI.';return 'L2'}
 if(/dashboard|report|analytic/.test(t)){s.subtype='report';s.reason='A reporting enhancement needs indicators, data and acceptance details for IT and CI.';return 'L2'}
 s.reason='More context is needed to choose the next section.';return null;
}
const AI_ENDPOINT=(window.DEMO_CONFIG&&window.DEMO_CONFIG.aiEndpoint)||'';
async function askAssistant(){
 if(!AI_ENDPOINT)return null;
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);
 try{
  const r=await fetch(AI_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},signal:ctrl.signal,body:JSON.stringify({title:s.title,need:s.need,benefit:s.benefit,system:s.system})});
  if(!r.ok)return null;
  const d=await r.json();
  return d&&d.level?d:null;
 }catch(e){return null}
 finally{clearTimeout(timer)}
}
function srcLine(){const m={ai:['ai','Proposed by Claude'],fallback:['warn','Assistant unreachable — built-in rules used'],rules:['','Proposed by the built-in rules']};const v=m[s.source]||m.rules;return `<span class="src ${v[0]}">${esc(v[1])}</span>`}
async function routeRequest(){
 const old=s.level;
 if(AI_ENDPOINT){s.thinking=true;render()}
 const ai=await askAssistant();
 s.thinking=false;
 if(ai){s.source='ai';s.reason=ai.reason||'';s.question=ai.question||'';if(ai.subtype&&ai.subtype!=='unknown')s.subtype=ai.subtype;s.level=ai.level==='UNCLEAR'?null:ai.level}
 else{s.source=AI_ENDPOINT?'fallback':'rules';s.question='';s.level=recommendation()}
 if(old&&old!==s.level){s.checks={};s.endorse={it:false,ci:false};log('Route changed; affected approvals and endorsements cleared.')}
 if(!s.level){log('Assistant asked for one more detail.');go(1,'Clarification needed');return}
 s.details.scope=s.need;s.details.accept=s.details.accept||s.benefit;
 log('Assistant suggested '+s.level+': '+s.reason);
 if(s.level==='L1'){log('Submitted directly to IT service queue.');go(1,'Sent to IT')}else go(2,'Draft · additional details');
}
function collect(){document.querySelectorAll('[data-field]').forEach(e=>{if(e.dataset.field.startsWith('d_'))s.details[e.dataset.field.slice(2)]=e.value.trim();else s[e.dataset.field]=e.type==='number'?Number(e.value):e.value.trim()});document.querySelectorAll('[data-check]').forEach(e=>s.checks[e.dataset.check]=e.checked)}
function fail(t){$('error').textContent=t;return false}
function required(keys){return keys.every(k=>String(s.details[k]||'').trim())}
function act(label,fn,primary=false){let b=document.createElement('button');b.textContent=label;if(primary)b.className='primary';b.onclick=()=>{collect();$('error').textContent='';fn()};$('actions').appendChild(b)}
function go(step,status){s.step=step;s.status=status;render()}
function render(){
 $('rid').textContent=s.id+' · Same record throughout';$('rtitle').textContent=s.title;$('status').textContent=s.status;$('steps').innerHTML=stages.map((x,i)=>({x,i})).filter(({i})=>s.level==='L1'?[0,1,5,6].includes(i):[0,2,3,4,5,6].includes(i)).map(({x,i},n)=>`<li class="${i===s.step?'active':i<s.step?'done':''}" ${i===s.step?'aria-current="step"':''}>${n+1}. ${x}</li>`).join('');$('error').textContent='';$('actions').replaceChildren();$('history').innerHTML=s.history.map(t=>`<li>${esc(t)}</li>`).join('')||'<li>Request not yet submitted.</li>';
 $('route').textContent=s.level?`${s.id} · ${s.level} — ${s.level==='L1'?'Service queue':s.level==='L2'?'Delivery backlog':'Project workspace'}. Updates remain linked to this request.`:'The requester does not select a level in the request form.';
 const coach=[['Next routes the request','The requester enters basic information, then Next sends the description to the assistant. It routes L1 directly to IT, or opens the L2/L3 questions before submission. A reviewer still decides.'],['L1 goes directly to IT','There is no additional L1 business questionnaire or CI approval. IT checks the service and any required access authorization before fulfilment. Unclear requests receive a follow-up question instead.'],['The requester completes the right section','Report questions differ from automation questions. L3 asks about project scope and affected business areas. The request reaches IT and CI only after these details are complete.'],['IT and CI review in parallel','Each department reviews in its own lane and endorses separately. IT assesses effort, ownership and capacity; CI confirms the classification, governance route and controls. Neither waits for the other, and either can return the request on its own.'],['Both endorsements meet in one decision','The joint decision opens only once IT and CI have both endorsed. The business approver reads the two endorsements side by side before releasing the work.'],['Execute the approved route','L1 uses the service queue, L2 the delivery backlog, and L3 the project workspace. Scope changes invalidate affected approvals and return the request for reassessment.'],['Accept and hand over','Business acceptance and support ownership complete the same record. Benefits can be reviewed later.']][s.step];$('coachTitle').textContent=coach[0];$('coach').textContent=coach[1];

 if(s.thinking){$('role').textContent='CURRENT ROLE · ASSISTANT';$('heading').textContent='Reading the request';$('form').innerHTML='<div class="thinking"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><div><b>Proposing a route</b><p>Matching the description against the three delivery routes. A reviewer still decides.</p></div></div>';return}
 if(s.step===0){$('role').textContent='CURRENT ROLE · BUSINESS OWNER';$('heading').textContent='Tell us what you need';$('form').innerHTML=field('title','Request title',s.title)+field('need','Business need',s.need,'textarea')+field('benefit','Expected benefit',s.benefit)+`<div class="fields">${field('owner','Business owner',s.owner)}${field('system','Affected system',s.system)}${field('date','Requested date · optional',s.date,'date')}</div>`;act('Next',()=>{if(!s.title||!s.need||!s.benefit||!s.owner||!s.system)return fail('Complete the title, need, benefit, owner and system.');routeRequest()},true)}
 if(s.step===1){
  if(!s.level){$('role').textContent='CURRENT ROLE · BUSINESS OWNER';$('heading').textContent='One more detail';$('form').innerHTML=field('clarification',s.question||'Is this access to an existing service, a report, an automation, or a cross-system change?',s.clarification||'','textarea');act('Continue',()=>{if(!s.clarification)return fail('Describe the requested outcome.');s.need+=' '+s.clarification;routeRequest()},true)}
  else {$('role').textContent='CURRENT ROLE · IT SERVICE OWNER';$('heading').textContent='L1 · Request received by IT';$('form').innerHTML=`<div class="notice success"><b>Sent directly to the IT service queue</b><p>${esc(s.reason)}</p><p>${esc(s.need)}</p>${srcLine()}</div>`+field('d_lead','Assigned IT owner',s.details.lead||'')+field('d_target','Service target date',s.details.target||'','date')+check('serviceAuth','Required service / access authorization verified');act('Return to requester',()=>{log('IT requested clarification.');go(0,'Needs information')});act('Start fulfilment',()=>{if(!required(['lead','target'])||!s.checks.serviceAuth)return fail('Assign an IT owner and target date, and verify the required authorization.');log('IT accepted the service request for fulfilment.');go(5,'In delivery')},true)}
 }
 if(s.step===2){$('role').textContent='CURRENT ROLE · BUSINESS OWNER';$('heading').textContent=s.level==='L3'?'Project details':s.subtype==='automation'?'Automation details':'Reporting details';
 let defs=[['scope','Scope / requested outcome',s.need],['accept','How will you confirm the result is successful?',s.benefit]];
 if(s.level==='L3')defs.push(['areas','Affected departments and systems',''],['sponsor','Business sponsor / accountable owner',''],['dependencies','Known dependencies and business constraints',''],['outcomes','Expected business outcomes / success measures','']);
 else if(s.subtype==='automation')defs.push(['steps','Current process steps',''],['trigger','What starts the process?',''],['exceptions','Exceptions and approval rules','']);
 else defs.push(['indicators','Required indicators / metrics',''],['data','Known data source or source owner',''],['users','Who will use the report?',''],['frequency','Required refresh frequency','']);
 $('form').innerHTML=`<div class="notice"><b>Suggested route: ${s.level}</b><p>${esc(s.reason)}</p>${srcLine()}</div>`+defs.map(([k,l,v])=>field('d_'+k,l,s.details[k]??v,k==='scope'?'textarea':'text')).join('');act('Back to basic information',()=>go(0,'Draft'));act('Submit to IT & CI',()=>{if(!required(defs.map(x=>x[0])))return fail('Complete the additional details. Use “Unknown — IT input needed” where appropriate.');log('Business owner completed '+s.level+' details; submitted to IT and CI.');go(3,'Awaiting IT + CI review')},true)
 }
 if(s.step===3){
  const L3=s.level==='L3',itOn=s.endorse.it,ciOn=s.endorse.ci,onCI=s.lane==='ci';
  $('role').textContent='CURRENT ROLE · '+(onCI?'CI REVIEWER':'IT REVIEWER');
  $('heading').textContent='IT and CI review in parallel';
  const pack=`<div class="notice"><b>${s.level} review pack</b><p>${esc(s.details.scope)}</p><p>Business owner: ${esc(s.owner)} · Suggested route: ${s.level}</p><p>${esc(s.reason)}</p>${srcLine()}</div>`;
  const tab=(k,name,on,sel)=>`<button type="button" class="lane${sel?' on':''}${on?' ok':''}" data-lane="${k}" aria-pressed="${sel}"><small>Department</small><b>${name}</b><span>${on?'Endorsed':'In review'}</span></button>`;
  const tabs=`<div class="lanes">${tab('it','IT review',itOn,!onCI)}${tab('ci','CI review',ciOn,onCI)}</div>`;
  let body;
  if(onCI){
   body=ciOn
    ?`<div class="notice success"><b>CI endorsement submitted</b><p>${esc(s.details.ciImpact)}</p></div>`
    :check('ciRoute','Classification and governance route confirmed')+check('ciControls','Process controls and compliance reviewed')+(L3?check('ciRisk','Risk / control owner review complete'):'')+field('d_ciImpact','Process impact / affected controls',s.details.ciImpact||'')+field('d_ciNote','CI note · required to return the request',s.details.ciNote||'');
  }else{
   body=itOn
    ?`<div class="notice success"><b>IT endorsement submitted</b><p>Effort ${esc(s.hours)} h · delivery owner ${esc(s.details.lead)}</p><p>Committed delivery date ${esc(s.details.target)}</p></div>`
    :field('hours','IT effort estimate · hours',s.hours,'number')+field('d_lead','IT delivery owner / project manager',s.details.lead||'')+field('d_target','Committed delivery date',s.details.target||'','date')+check('feasible','Technical approach and dependencies reviewed')+check('capacity','Resources and delivery date confirmed')+field('d_itNote','IT note · required to return the request',s.details.itNote||'');
  }
  $('form').innerHTML=pack+tabs+body;
  document.querySelectorAll('[data-lane]').forEach(b=>b.onclick=()=>{collect();s.lane=b.dataset.lane;render()});
  if(onCI&&!ciOn){
   act('Return to requester',()=>{if(!s.details.ciNote)return fail('Record what CI needs before returning the request.');log('CI returned the request: '+s.details.ciNote);go(2,'Needs information')});
   act('Submit CI endorsement',()=>{if(!s.checks.ciRoute||!s.checks.ciControls||(L3&&!s.checks.ciRisk)||!required(['ciImpact']))return fail('Confirm the classification and controls, and record the process impact.');s.endorse.ci=true;log('CI endorsed the request.');s.status=s.endorse.it?'Both endorsements complete':'Awaiting IT endorsement';render()},true);
  }
  if(!onCI&&!itOn){
   act('Return to requester',()=>{if(!s.details.itNote)return fail('Record what IT needs before returning the request.');log('IT returned the request: '+s.details.itNote);go(2,'Needs information')});
   act('Submit IT endorsement',()=>{if(!Number.isFinite(s.hours)||s.hours<0||!required(['lead','target'])||!s.checks.feasible||!s.checks.capacity)return fail('Give a valid effort estimate, delivery owner and committed date, and confirm both statements.');s.endorse.it=true;log('IT endorsed the request: '+s.hours+' h, owner '+s.details.lead+'.');s.status=s.endorse.ci?'Both endorsements complete':'Awaiting CI endorsement';render()},true);
  }
  if(!onCI&&itOn&&!ciOn)act('Go to CI review',()=>{s.lane='ci';render()},true);
  if(onCI&&ciOn&&!itOn)act('Go to IT review',()=>{s.lane='it';render()},true);
  if(itOn&&ciOn)act('Open joint decision',()=>{log('IT and CI both endorsed; joint decision opened.');go(4,'Joint decision')},true);
 }
 if(s.step===4){
  $('role').textContent='CURRENT ROLE · JOINT DECISION';
  $('heading').textContent='Two endorsements, one decision';
  let labels=s.level==='L2'
   ?['Business owner: scope and acceptance agreed','IT and CI endorsements read together']
   :['Sponsor: business case and scope endorsed','IT and CI endorsements read together','Relevant risk / control owner: required review complete'];
  const clear=()=>{s.checks={};s.endorse={it:false,ci:false};s.lane='it'};
  $('form').innerHTML=`<div class="notice"><b>${s.level} decision pack</b><p>${esc(s.details.scope)}</p><p>Business owner: ${esc(s.owner)} · Suggested route: ${s.level}</p><p>${esc(s.reason)}</p>${srcLine()}</div><div class="endorsements"><div class="end"><small>IT review</small><b>Endorsed</b><p>Effort ${esc(s.hours)} h · ${esc(s.details.lead)}</p><p>Committed ${esc(s.details.target)}</p></div><div class="end"><small>CI review</small><b>Endorsed</b><p>${esc(s.details.ciImpact)}</p></div></div>`+Object.entries(s.details).filter(([k])=>!['scope','lead','target','note','ciImpact','itNote','ciNote'].includes(k)).map(([k,v])=>`<p><b>${esc(k.replace(/_/g,' '))}:</b> ${esc(v)}</p>`).join('')+labels.map((l,i)=>check('a'+i,l)).join('')+field('d_note','Decision / clarification note',s.details.note||'');
  act('Reassess classification',()=>{log('Reviewers requested reassessment of the route; both endorsements cleared.');clear();go(0,'Needs reassessment')});
  act('Request clarification',()=>{if(!s.details.note)return fail('Add the clarification needed.');log('Clarification requested: '+s.details.note);clear();go(2,'Needs information')});
  act('Defer',()=>{if(!s.details.note)return fail('Record why the request is deferred.');log('Deferred: '+s.details.note);s.status='Deferred';render()});
  act('Reject',()=>{if(!s.details.note)return fail('Record the rejection reason.');log('Rejected: '+s.details.note);s.status='Rejected';render()});
  act('Approve & release work',()=>{if(s.status==='Rejected')return fail('Reopen the review before approving a rejected request.');if(!labels.every((_,i)=>s.checks['a'+i]))return fail('Complete the required approvals.');log('Approved on both endorsements; work released.');go(5,'In delivery')},true);
  if(s.status==='Rejected')act('Reopen review',()=>{labels.forEach((_,i)=>s.checks['a'+i]=false);log('Review reopened.');go(4,'Joint decision')});
 }
 if(s.step===5){$('role').textContent='CURRENT ROLE · DELIVERY TEAM';$('heading').textContent={L1:'Fulfil the service request',L2:'Build and test the deliverable',L3:'Execute the project milestones'}[s.level];$('form').innerHTML=`<div class="notice">Execution workspace: <b>${{L1:'Service queue',L2:'Delivery backlog',L3:'Project workspace'}[s.level]}</b><p>Linked to ${s.id} · ${esc(s.details.lead)} · ${esc(s.details.target)}</p></div>`+check('built',s.level==='L1'?'Service fulfilled and permission verified':'Build / milestones complete and tested')+field('d_evidence','Delivery evidence / test summary',s.details.evidence||'','textarea')+field('d_support','Support owner after handover',s.details.support||'');act('Scope changed · reassess',()=>{log('Scope changed; previous approval invalidated and reassessment required.');s.checks={};s.details.target='';s.details.evidence='';go(0,'Reassessment required')});act('Send for acceptance',()=>{if(!s.checks.built||!required(['evidence','support']))return fail('Confirm completion, record evidence and name the support owner.');log('Delivery submitted for business acceptance.');go(6,'Awaiting acceptance')},true)}
 if(s.step===6){$('role').textContent='CURRENT ROLE · BUSINESS OWNER';$('heading').textContent=s.status==='Closed'?'Accepted and handed over':'Verify the result';$('form').innerHTML=`<div class="receipt"><b>Acceptance criteria</b><p>${esc(s.details.accept)}</p><b>Delivery evidence</b><p>${esc(s.details.evidence)}</p><b>Support owner</b><p>${esc(s.details.support)}</p></div>`+(s.status==='Closed'?'<div class="notice success">Closed in the original request record. Benefit follow-up remains separate from technical completion.</div>':check('accepted','I verified the agreed acceptance criteria')+(s.level==='L1'?'':field('d_benefitDate','Business benefit review date',s.details.benefitDate||'','date'))+field('d_feedback','Acceptance / rework feedback',s.details.feedback||''));if(s.status!=='Closed'){act('Return for rework',()=>{if(!s.details.feedback)return fail('Describe what needs to be fixed.');log('Returned for rework: '+s.details.feedback);s.checks.built=false;s.checks.accepted=false;go(5,'Rework required')});act('Accept & close',()=>{if(!s.checks.accepted||(s.level!=='L1'&&!s.details.benefitDate))return fail('Verify acceptance and set a benefit review date when required.');log('Delivery accepted; request closed with a named support owner.');s.status='Closed';render()},true)}}
}
document.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{if(s&&s.step>0&&!confirm('Start this example from the beginning? Current demo progress will be replaced.'))return;start(Number(b.dataset.case))});$('blueprint').onclick=()=>{$('matrix').hidden=!$('matrix').hidden;$('blueprint').setAttribute('aria-expanded',!$('matrix').hidden)};if($('share'))$('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);$('share').textContent='Link copied';setTimeout(()=>$('share').textContent='Copy link',2000)}catch{prompt('Copy this demo link:',location.origin+location.pathname)}};start(1);
