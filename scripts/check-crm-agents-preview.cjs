const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const source = read('project-previews/crm-agents.js');
const css = read('project-previews/crm-agents.css');
const context = vm.createContext({HTMLElement:class { attachShadow() {} }, customElements:{get:()=>true}, URL, requestAnimationFrame:()=>1});
vm.runInContext(source
  .replace("import { ICONS } from './dental-icons.js';", read('project-previews/dental-icons.js').replace('export const ICONS', 'const ICONS'))
  .replace("import { renderPreview, stopPreviewLoading } from './preview-styles.js?v=2';", 'const renderPreview=(root,urls,markup)=>{root.innerHTML=markup;};const stopPreviewLoading=()=>{};')
  .replaceAll('import.meta.url', "'https://example.com/project-previews/crm-agents.js'") + '\nthis.Preview=CrmAgentWorkflow;', context);

for (const project of ['dental','horecavent']) {
  const preview = new context.Preview();
  const attrs = {locale:'ru', project};
  preview.getAttribute = key => attrs[key] || null;
  preview.motion = {matches:false};
  preview.shadowRoot = {innerHTML:'', querySelector:()=>null};
  preview.update = () => {};
  preview.syncClock = () => { preview.running = preview.wanted && preview.stage < 3 && !(preview.stage === 2 && preview.issue); };
  preview.isConnected = true;
  preview.abort = {};
  preview.select(3);
  assert.equal(preview.stage,2,'A missing field or file blocks the human approval stage');
  assert.equal(preview.draftRuns,1);
  assert.equal(preview.checkRuns,1);
  preview.confirm();
  assert.equal(preview.confirmed,false,'Agents cannot approve or send');
  assert.ok(preview.reviewMarkup().includes('data-action="resolve"'));
  assert.ok(!preview.reviewMarkup().includes('data-action="confirm"'));
  preview.select(2);
  assert.equal(preview.checkRuns,1,'Viewing a stage does not reprocess the same revision');
  preview.resolve();
  assert.equal(preview.stage,2,'New evidence resumes at verification');
  assert.equal(preview.issue,'');
  assert.equal(preview.draftRuns,1,'The first agent is not rerun after missing data is supplied');
  assert.equal(preview.checkRuns,2);
  assert.ok(!preview.reviewMarkup().includes('data-action="confirm"'),'The recheck finishes before a human can approve');
  preview.lastTime = 0;
  for (let t=100;t<=2300;t+=100) preview.tick(t);
  assert.equal(preview.stage,3);
  assert.equal(preview.confirmed,false,'Playback never performs the human action');
  assert.equal(preview.running,false,'Playback stops at human review');
  assert.ok(preview.reviewMarkup().includes('data-action="confirm"'));
  preview.confirm();
  assert.equal(preview.confirmed,true);
  assert.ok(preview.reviewMarkup().includes(project==='dental'?'Администратор подтвердил':'Менеджер проверил'));
  preview.motion.matches = true;
  preview.restart();
  assert.equal(preview.stage,2,'Reduced motion presents a static check result');
  assert.equal(preview.confirmed,false);
  assert.equal(preview.wanted,false);
  preview.resolve();
  assert.equal(preview.stage,3);
  assert.equal(preview.draftRuns,1);
  assert.equal(preview.checkRuns,2);
  preview.conflict = true;
  preview.restart();
  if (project==='dental') {
    assert.ok(preview.issue.includes('A2'));
    assert.ok(preview.sourceMarkup().includes('DEMO-36'));
    assert.ok(preview.draftMarkup().includes('A2 / A3'));
  }
  preview.resolve();
  assert.ok(!preview.issue);
  attrs.locale='en';
  preview.render();
  const markup=preview.shadowRoot.innerHTML;
  assert.ok(markup.includes('Ollama + Qwen3 + Open WebUI'));
  assert.equal((markup.match(/class="agent-node"/g)||[]).length,4);
  assert.equal((markup.match(/class="wire"/g)||[]).length,3);
  assert.ok(markup.includes('Sample data'));
  assert.ok(!/[А-Яа-яЁё]/.test(markup),'The entire workflow is localized');
  const knowledge = preview.knowledgeFlow();
  assert.ok(knowledge.includes('RAG · Open WebUI'));
  assert.ok(knowledge.includes('Qwen3 · Ollama'));
  assert.equal((knowledge.match(/class="knowledge-node"/g)||[]).length,4);
  assert.equal((knowledge.match(/class="knowledge-wire"/g)||[]).length,3);
  if(project === 'horecavent') {
    assert.ok(knowledge.includes('Task and site context'));
    assert.ok(knowledge.includes('site-specific task comment'));
    assert.ok(preview.storageFlow().includes('File server'));
    for(const role of ['worker','manager','client']) {
      const visible=preview.visibleMaterials(role);
      assert.ok(visible.length>0);
      assert.ok(visible.every(item=>item.object!=='HV-901'),'Another client is never visible');
      if(role!=='manager') assert.ok(visible.every(item=>item.object==='HV-204'),'Workers and clients only see their own site');
      if(role==='client') assert.ok(visible.every(item=>item.shared),'Client sees only shared site materials');
    }
    assert.equal(preview.visibleMaterials('unknown').length,0,'Unknown roles receive no materials');
    assert.equal(preview.visibleMaterials('toString').length,0,'Prototype keys cannot bypass role validation');
    const prior=preview.storageRole;
    preview.selectStorageRole('admin');
    assert.equal(preview.storageRole,prior);
    const storagePanel={innerHTML:''};
    const roleButtons=['worker','manager','client'].map(role=>({dataset:{storageRole:role},attributes:{},setAttribute(key,value){this.attributes[key]=value;}}));
    preview.shadowRoot={querySelector:key=>key==='[data-storage-data]'?storagePanel:null,querySelectorAll:()=>roleButtons};
    preview.selectStorageRole('manager');
    assert.ok(storagePanel.innerHTML.includes('HV-205'));
    assert.ok(!storagePanel.innerHTML.includes('HV-901'));
    preview.selectStorageRole('client');
    assert.ok(!storagePanel.innerHTML.includes('HV-205'));
    assert.ok(storagePanel.innerHTML.includes('HV-204'));
    assert.equal(roleButtons[2].attributes['aria-pressed'],'true');
    assert.equal(roleButtons[1].attributes['aria-pressed'],'false');
    preview.selectStorageRole('worker');
  } else {
    assert.ok(knowledge.includes('Lab knowledge base'));
    assert.ok(knowledge.includes('Work order and production stage'));
    assert.ok(knowledge.includes('task comment for the technician'));
    assert.ok(!knowledge.includes('site context'));
    assert.equal(preview.storageFlow(),'','The file server is only attributed to HorecaVent');
  }

  const node = () => ({dataset:{}, attributes:{}, setAttribute(key,value){this.attributes[key]=value;}});
  const nodes=Object.fromEntries(['.agents','[data-source]','[data-draft]','[data-review]','[data-status]','[data-action="play"]','[data-action="next"]'].map(key=>[key,node()]));
  const stages=Array.from({length:4},(_,i)=>Object.assign(node(),{dataset:{stage:String(i)}}));
  preview.shadowRoot={querySelector:key=>nodes[key]||null,querySelectorAll:()=>stages};
  preview.update=context.Preview.prototype.update;
  preview.update();
  assert.equal(nodes['.agents'].dataset.stage,'3','Mobile content follows the selected stage');
  assert.equal(stages[3].attributes['aria-pressed'],'true');
  assert.equal(nodes['[data-action="next"]'].disabled,true,'Auto progression stops at human review');
  assert.ok(nodes['[data-review]'].innerHTML.includes('data-action="confirm"'));
  assert.ok(nodes['[data-status]'].textContent.includes('Checks: 2'));
  preview.confirm();
  assert.ok(!nodes['[data-review]'].innerHTML.includes('data-action="confirm"'));
  assert.ok(nodes['[data-review]'].innerHTML.includes(project==='dental'?'administrator confirmed':'manager reviewed'));
  preview.restart();
  assert.equal(nodes['[data-action="play"]'].disabled,true,'Missing evidence requires a human action, not play');
  assert.equal(stages[3].attributes['aria-disabled'],'true');
}
assert.ok(!/\bfetch\s*\(|XMLHttpRequest|<iframe|localStorage/.test(source),'The portfolio demo never sends data to real agents or clients');
for(const file of ['crm-agents.js','crm-agents.css']) assert.equal(read('project-previews/'+file),fs.readFileSync(path.resolve(root,'../apps/frontend/public/project-previews/'+file),'utf8'));
assert.ok(source.includes('stopPreviewLoading(this.shadowRoot)'));
assert.ok(source.includes('this.abort?.abort()'));
assert.ok(source.includes('this.observer?.disconnect()'));
assert.ok(source.includes('!ready.hidden'));
assert.ok(css.includes('prefers-reduced-motion'));
assert.ok(css.includes('@container agents (max-width:600px)'));
assert.ok(css.includes('animation-play-state:paused'));
for (const file of ['data/projects.json','data/live-projects.json','api/v1/projects/index.html']) {
  const projects=JSON.parse(read(file));
  for (const slug of ['web-app-demo','work-schedule-crm']) {
    const project=projects.find(item=>item.slug===slug);
    for (const lang of ['ru','en']) assert.ok(project['description_'+lang].includes('Ollama + Qwen3 + Open WebUI'));
    for (const technology of ['Ollama','Qwen3','Open WebUI']) assert.ok(project.stack.includes(technology));
  }
}
const expectedProjects = JSON.parse(read('data/projects.json')).filter(p=>['web-app-demo','work-schedule-crm'].includes(p.slug));
const dentalProject = expectedProjects.find(p=>p.slug==='web-app-demo');
assert.ok(dentalProject.description_ru.includes('Для автоматизации процессов запустил ИИ-агентов на локальном сервере клиента. Первый ИИ-агент'));
assert.ok(dentalProject.description_en.includes("To automate workflows, I deployed AI agents on the client's local server. The first AI agent"));
assert.ok(dentalProject.description_ru.includes('базу знаний лаборатории через RAG в Open WebUI'));
assert.ok(dentalProject.description_ru.includes('комментарии к заданиям зуботехников'));
assert.ok(dentalProject.description_en.includes('laboratory knowledge base through Open WebUI RAG'));
const horecaProject = expectedProjects.find(p=>p.slug==='work-schedule-crm');
assert.ok(horecaProject.description_ru.includes('Подключил базу знаний через RAG в Open WebUI'));
assert.ok(horecaProject.description_ru.includes('Qwen3 через Ollama формирует комментарий к заданию'));
assert.ok(horecaProject.description_en.includes('Open WebUI RAG'));
assert.ok(horecaProject.description_en.includes('site-specific task comment'));
assert.ok(horecaProject.description_ru.includes('файловый сервер для материалов по объектам'));
assert.ok(horecaProject.description_ru.includes('Работники, менеджеры и заказчики видят только свои данные'));
assert.ok(horecaProject.description_en.includes('Workers, managers and clients can access only their own data'));
for(const expected of expectedProjects) {
  const api=JSON.parse(read(`api/v1/projects/${expected.slug}/index.html`));
  assert.deepEqual(api,expected,'Individual project API matches the catalog');
  assert.ok(read(`projects/${expected.slug}/index.html`).includes(expected.description_ru),'The project detail page includes the new description');
}
function flightProjects(html) {
  const entries=[...html.matchAll(/<script>self\.__next_f\.push\((.*?)\)<\/script>/gs)].map(m=>JSON.parse(m[1])).filter(v=>v[0]===1&&typeof v[1]==='string');
  const projects=[];
  function collect(value) {
    if(!value||typeof value!=='object') return;
    if(['web-app-demo','work-schedule-crm'].includes(value.slug)) projects.push(value);
    for(const child of Object.values(value)) collect(child);
  }
  for(const line of entries.map(v=>v[1]).join('').split('\n')) {
    const raw=line.slice(line.indexOf(':')+1);
    if(!['[','{'].includes(raw[0])) continue;
    let data;try{data=JSON.parse(raw);}catch{continue;}
    collect(data);
  }
  return projects;
}
for(const file of ['index.html','404.html']) {
  const html=read(file);
  const projects=flightProjects(html);
  assert.equal(projects.length,2,'Both refreshed CRM projects are in the initial client payload');
  for(const expected of expectedProjects) {
    const project=projects.find(p=>p.slug===expected.slug);
    for(const key of ['description_ru','description_en','stack']) assert.deepEqual(project[key],expected[key],`Hydration keeps the new ${key}`);
  }
  const description=html.match(/<calls-llm-preview\b[^>]*\bdescription="([^"]*)"/)[1].replaceAll('&#10;','\n').replaceAll('&quot;','"').replaceAll('&gt;','>').replaceAll('&lt;','<').replaceAll('&amp;','&');
  const calls=JSON.parse(read('data/projects.json')).find(p=>p.slug==='calls');
  assert.equal(description,calls.description_ru,'The first project SSR and hydration descriptions match');
}
console.log('CRM agents: missing data, contradictions, resumed checks, manual approval, playback, localization and asset parity passed.');

const storagePreview = new context.Preview();
const storageAttrs = {project:'horecavent',locale:'ru'};
storagePreview.getAttribute = key => storageAttrs[key] || null;
storagePreview.shadowRoot = {innerHTML:'',querySelector:()=>null};
storagePreview.update = () => {};
storagePreview.render();
assert.ok(!storagePreview.shadowRoot.innerHTML.includes('class="storage"'));
storageAttrs.view = 'storage';
storagePreview.render();
assert.ok(storagePreview.shadowRoot.innerHTML.includes('class="storage"'));
assert.ok(!storagePreview.shadowRoot.innerHTML.includes('class="agent-flow"'));

assert.ok(!storagePreview.shadowRoot.innerHTML.includes('agents-header'));

storageAttrs.view = 'knowledge';
storagePreview.render();
assert.ok(storagePreview.shadowRoot.innerHTML.includes('Подготовка заданий · техническая схема RAG'));
assert.ok(storagePreview.shadowRoot.innerHTML.includes('От задания — к инструкции из базы знаний'));
assert.ok(!storagePreview.shadowRoot.innerHTML.includes('class="agent-flow"'));
delete storageAttrs.view;
storagePreview.render();
assert.ok(!storagePreview.shadowRoot.innerHTML.includes('class="knowledge"'));
assert.ok(!storagePreview.shadowRoot.innerHTML.includes('От задания — к проверенному отчёту'));

storageAttrs.view = 'knowledge';
storagePreview.select(3);
assert.equal(storagePreview.stage,3,'Knowledge retrieval reaches its final instruction without report evidence checks');
storagePreview.motion={matches:true};
storagePreview.restart();
assert.equal(storagePreview.stage,3,'Reduced motion shows the complete knowledge example');
assert.equal(storagePreview.wanted,false);
storagePreview.select(1);
assert.equal(storagePreview.stage,1,'Knowledge steps are manually selectable');
assert.equal(storagePreview.wanted,false);
assert.ok(storagePreview.knowledgeExample().includes('Регламент вентиляции · § 4.2'));

context.document={hidden:false};
context.cancelAnimationFrame=()=>{};
context.performance={now:()=>0};
const rag = new context.Preview();
rag.getAttribute=key=>({view:'knowledge',project:'horecavent'})[key]||null;
rag.setAttribute=()=>{};
rag.shadowRoot={querySelector:key=>key==='[data-preview-content]'?{hidden:false}:null};
rag.isConnected=true;rag.abort={};rag.visible=true;rag.wanted=true;
rag.select(0,false);
assert.equal(rag.running,true,'Knowledge autoplay runs when visible and styles are ready');
for(let i=1;i<=22;i++)rag.tick(i*100);
assert.equal(rag.stage,1,'Knowledge autoplay advances from the task to retrieval');
context.document.hidden=true;rag.syncClock();
assert.equal(rag.running,false,'Knowledge animation stops in a hidden tab');
context.document.hidden=false;rag.visible=false;rag.syncClock();
assert.equal(rag.running,false,'Knowledge animation stops outside the viewport');

storageAttrs.project='dental'; storageAttrs.view='knowledge';
storagePreview.render();
assert.ok(storagePreview.shadowRoot.innerHTML.includes('Наряд DL-1052 · Этап: моделирование'));
assert.ok(storagePreview.shadowRoot.innerHTML.includes('регламент лаборатории § 2.1'));
assert.ok(!storagePreview.shadowRoot.innerHTML.includes('HV-204'));
assert.ok(!storagePreview.shadowRoot.innerHTML.includes('class="agent-flow"'));
delete storageAttrs.view; storagePreview.render();
assert.ok(!storagePreview.shadowRoot.innerHTML.includes('class="knowledge"'));
assert.ok(storagePreview.shadowRoot.innerHTML.includes('class="agent-flow"'));
