const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const source=read('project-previews/updater-1c.js');
const context=vm.createContext({HTMLElement:class{attachShadow(){}},customElements:{get:()=>true},URL,requestAnimationFrame:()=>1});
vm.runInContext(source
  .replace("import { ICONS } from './tm-icons.js';",read('project-previews/tm-icons.js').replace('export const ICONS','const ICONS'))
  .replace("import { renderPreview, stopPreviewLoading } from './preview-styles.js?v=2';",'const renderPreview=(root,urls,markup)=>{root.innerHTML=markup;};const stopPreviewLoading=()=>{};')
  .replace("import { projectHeading, projectSummary, DIAGRAM_STYLESHEET } from './project-diagram.js?v=10';",require('./project-diagram-fixture.cjs'))
  .replaceAll('import.meta.url',"'https://example.com/updater-1c.js'")+'\nthis.Preview=Updater1cPreview;',context);
const preview=new context.Preview(),attrs={locale:'ru',description:'<script>test</script>'};
preview.getAttribute=key=>attrs[key]||null;preview.shadowRoot={querySelector:()=>null};preview.style={setProperty(){}};
preview.syncClock=()=>{};preview.motion={matches:false};
preview.render();let html=preview.shadowRoot.innerHTML;
assert.ok(html.includes('&lt;script&gt;test&lt;/script&gt;'));assert.ok(!html.includes('<script>'));
assert.equal((html.match(/role="tab"/g)||[]).length,4);
assert.ok(html.indexOf('Подробнее о проекте')<html.indexOf('feature-map'));
assert.ok(html.includes('https://primasoft.md/'));assert.ok(html.includes('реальные базы и файлы не изменяются'));
assert.equal(preview.nextRelease(30248,[30250,30247,30249]),30249);
assert.equal(preview.nextRelease(30250,[30249,30250]),null);
assert.equal(preview.nextRelease(1,[2.5,NaN,3,2]),2);
assert.ok(preview.stage().includes('Другие сеансы'));
preview.select(1);assert.ok(preview.stage().includes('30249'));assert.ok(preview.stage().includes('без пропуска релизов'));
preview.select(2);assert.ok(preview.stage().includes('/DumpIB'));assert.ok(preview.stage().includes('Только после этого'));
preview.setScenario('backup-error');assert.equal(preview.blocked,true);assert.ok(preview.stage().includes('Предыдущий backup сохранён'));
preview.select(3);assert.ok(preview.stage().includes('Конфигурация не изменена'));assert.ok(!preview.stage().includes('установлена'));
preview.setScenario('inactive');for(let i=0;i<4;i++){preview.select(i);assert.ok(preview.stage().includes('Запуск заблокирован'));assert.ok(!preview.stage().includes('/LoadCfg'));}
preview.setScenario('active');preview.select(3);preview.elapsed=6000;assert.ok(preview.stage().includes('Версия 30249 установлена'));
assert.ok(preview.stage().includes('/LoadCfg'));assert.ok(preview.stage().includes('/UpdateDBCfg'));
preview.motion.matches=true;preview.select(0);assert.equal(preview.elapsed,7999);assert.equal(preview.wanted,false);
for(const bad of [-1,4,NaN,1.3]){preview.select(bad);assert.equal(preview.step,0);}
preview.setScenario('invalid');assert.equal(preview.scenario,'active');
attrs.locale='en';preview.render();assert.ok(!/[А-Яа-яЁё]/.test(preview.shadowRoot.innerHTML));
for(let i=0;i<4;i++){preview.select(i);assert.ok(!/[А-Яа-яЁё]/.test(preview.stage()+preview.journal()));}
preview.running=true;preview.elapsed=7900;preview.lastTime=0;preview.tick(100);assert.equal(preview.elapsed,0);assert.equal(preview.step,0);
assert.ok(!/\bfetch\s*\(|XMLHttpRequest|<iframe|WebSocket\s*\(|localStorage/.test(source));
assert.ok(source.includes('stopPreviewLoading(this.shadowRoot)'));assert.ok(source.includes("querySelector('[data-preview-content][hidden]')"));
for(const file of ['updater-1c.js','updater-1c.css','updater-host.css'])assert.equal(read('project-previews/'+file),fs.readFileSync(path.resolve(root,'../apps/frontend/public/project-previews/'+file),'utf8'));
assert.ok(read('project-previews/updater-1c.css').includes('prefers-reduced-motion'));
const expected=['calls','trading-robot','work-schedule-crm','primasoft-updater','web-app-demo','radio-components','electronic-components','furniture','paints'];
for(const file of ['data/projects.json','data/live-projects.json','api/v1/projects/index.html']){
  const all=JSON.parse(read(file)),web=all.filter(p=>p.showcase_meta.project_type==='web');
  assert.deepEqual(web.map(p=>p.slug),expected);assert.deepEqual(web.map(p=>p.sort_order),[1,2,3,4,5,6,7,8,9]);
  assert.equal(new Set(all.map(p=>p.id)).size,all.length);
  const updater=web[3];assert.equal(updater.summary_ru,'1С');assert.ok(updater.stack.includes('C#'));assert.equal(updater.repository_url,null);
  for(const p of web)assert.deepEqual(JSON.parse(read(`api/v1/projects/${p.slug}/index.html`)),p);
}
for(const file of ['index.html','404.html']){
  const html=read(file);assert.ok(html.includes('data-project="calls"'));assert.ok(html.includes('<calls-llm-preview'));assert.ok(html.includes('updater-1c.js?v=4'));
  assert.ok(html.includes('>C#</span>'));assert.ok(html.includes('>C++</span>'));
  const entries=[...html.matchAll(/<script>self\.__next_f\.push\((.*?)\)<\/script>/gs)].map(m=>JSON.parse(m[1])).filter(v=>v[0]===1&&typeof v[1]==='string');
  const lists=[],settings=[];
  function collect(v){if(!v||typeof v!=='object')return;if(Array.isArray(v)&&v.every(p=>p?.slug)&&v.some(p=>p.slug==='calls'))lists.push(v);if(v.skills)settings.push(v.skills);Object.values(v).forEach(collect);}
  for(const line of entries.map(v=>v[1]).join('').split('\n')){const raw=line.slice(line.indexOf(':')+1);if(!['[','{'].includes(raw[0]))continue;let d;try{d=JSON.parse(raw);}catch{continue;}collect(d);}
  assert.equal(lists.length,1);assert.deepEqual(lists[0].filter(p=>p.showcase_meta.project_type==='web').map(p=>p.slug),expected);
  for(const skills of settings)assert.equal(skills[skills.indexOf('C#')+1],'C++');
  const name=[...new Set(html.match(/app\/page-[a-f0-9]+\.js/g))][0],chunk=read('_next/static/chunks/'+name);
  assert.ok(chunk.includes('"primasoft-updater"===n.slug?(0,r.jsx)("updater-1c-preview",{locale:a,description:m})'));
}
for(const file of ['data/site-settings.json','data/live-site-settings.json','api/v1/site-settings/index.html']){
  const settings=JSON.parse(read(file));assert.equal(settings.skills[settings.skills.indexOf('C#')+1],'C++');
}
assert.ok(read('projects/primasoft-updater/index.html').includes('<updater-1c-preview'));assert.ok(read('sitemap.xml').includes('/projects/primasoft-updater/'));
console.log('Updater: four scenes, release order, backup and access stops, localization, project order, SSR parity and C++ skill passed.');
