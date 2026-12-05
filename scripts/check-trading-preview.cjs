const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const source=read('project-previews/trading-robot.js');
const context=vm.createContext({HTMLElement:class{attachShadow(){}},customElements:{get:()=>true},URL,Intl,requestAnimationFrame:()=>1});
vm.runInContext(source
  .replace("import { ICONS } from './tm-icons.js';",read('project-previews/tm-icons.js').replace('export const ICONS','const ICONS'))
  .replace("import { renderPreview, stopPreviewLoading } from './preview-styles.js?v=2';",'const renderPreview=(root,urls,markup)=>{root.innerHTML=markup;};const stopPreviewLoading=()=>{};')
  .replace("import { projectHeading, projectSummary, DIAGRAM_STYLESHEET } from './project-diagram.js?v=11';",require('./project-diagram-fixture.cjs'))
  .replaceAll('import.meta.url',"'https://example.com/project-previews/trading-robot.js'")+'\nthis.Preview=TradingRobotPreview;',context);
const preview=new context.Preview();
const attrs={locale:'ru',description:'Project <script>alert(1)</script>'};
preview.getAttribute=key=>attrs[key]||null;
preview.shadowRoot={innerHTML:'',querySelector:()=>null};
preview.style={setProperty:()=>{}};
preview.motion={matches:false};
preview.syncClock=()=>{};
preview.render();
assert.ok(preview.shadowRoot.innerHTML.includes('&lt;script&gt;'));
assert.ok(!preview.shadowRoot.innerHTML.includes('<script>'));
assert.ok(!preview.shadowRoot.innerHTML.includes('В разработке'));
assert.ok(preview.shadowRoot.innerHTML.includes('реальные заявки не отправляются'));
assert.equal((preview.shadowRoot.innerHTML.match(/role="tab"/g)||[]).length,4);
assert.ok(preview.shadowRoot.innerHTML.indexOf('Подробнее о проекте')<preview.shadowRoot.innerHTML.indexOf('class="feature-map"'));
assert.equal(preview.levels().map(l=>l.price).join(','),'96,97.6,99,101,102.4,104');
assert.equal(preview.levels().filter(l=>l.side==='buy').length,3);
assert.equal(preview.levels().filter(l=>l.side==='sell').length,3);
preview.broker='finam';assert.ok(preview.connection().includes('gRPC'));
preview.broker='alfa';assert.ok(preview.connection().includes('WebSocket'));
preview.select(2);
assert.equal(preview.anchor,100);
assert.ok(preview.grid(true).includes('Подтверждена сделка'));
assert.equal((preview.grid(true).match(/>Исполнена</g)||[]).length,1);
preview.elapsed=3000;
assert.equal(preview.anchor,100,'Do not rebuild before cancellation confirmation');
assert.ok(preview.grid(true).includes('Снятие 5 оставшихся заявок'));
assert.equal((preview.grid(true).match(/>Снята</g)||[]).length,5);
preview.elapsed=6000;
assert.equal(preview.anchor,101);
assert.equal(preview.levels(preview.anchor).map(l=>l.price).join(','),'96.96,98.58,99.99,102.01,103.42,105.04');
assert.ok(preview.grid(true).includes('Новая сетка от последней сделки'));
assert.equal((preview.grid(true).match(/>Активна</g)||[]).length,6);
preview.feature=3;
preview.manualPause=true;
assert.ok(preview.recovery().includes('Пауза сохранена — заявок нет'));
assert.ok(!preview.recovery().includes('сетка продолжена'));
preview.manualPause=false;
assert.ok(preview.recovery().includes('сетка продолжена'));
preview.motion.matches=true;preview.select(1);
assert.equal(preview.elapsed,9999);
assert.equal(preview.wanted,false);
for(const bad of [-1,4,NaN,1.5]){preview.select(bad);assert.equal(preview.feature,1);}
attrs.locale='en';preview.render();
assert.ok(!preview.shadowRoot.innerHTML.includes('In development'));
assert.ok(preview.shadowRoot.innerHTML.includes('no real orders are sent'));
assert.ok(!/[А-Яа-яЁё]/.test(preview.shadowRoot.innerHTML));
assert.ok(preview.connection().includes('One engine, two brokers'));
preview.running=true;preview.feature=1;preview.elapsed=9900;preview.lastTime=0;preview.tick(100);
assert.equal(preview.feature,2);assert.equal(preview.elapsed,0);
preview.running=false;preview.tick(200);assert.equal(preview.elapsed,0);
assert.ok(!/\bfetch\s*\(|XMLHttpRequest|<iframe|WebSocket\s*\(|localStorage/.test(source),'No real broker requests or account storage');
assert.ok(source.includes('stopPreviewLoading(this.shadowRoot)'));
assert.ok(source.includes("querySelector('[data-preview-content][hidden]')"));
for(const file of ['trading-robot.js','trading-robot.css','trading-host.css'])assert.equal(read('project-previews/'+file),fs.readFileSync(path.resolve(root,'../apps/frontend/public/project-previews/'+file),'utf8'));
assert.ok(read('project-previews/trading-robot.css').includes('prefers-reduced-motion'));
assert.ok(read('project-previews/trading-robot.css').includes('@container trading (max-width:600px)'));
for(const file of ['data/projects.json','data/live-projects.json','api/v1/projects/index.html']){
  const projects=JSON.parse(read(file));const web=projects.filter(p=>p.showcase_meta.project_type==='web').sort((a,b)=>a.sort_order-b.sort_order);
  assert.equal(web[0].slug,'calls');assert.equal(web[1].slug,'trading-robot');assert.equal(web[2].slug,'work-schedule-crm');
  assert.equal(web[1].title_ru,'РОБОТ');assert.equal(web[1].title_en,'ROBOT');
  const robot=web[1];assert.equal(robot.live_url,null);assert.equal(robot.repository_url,null);assert.ok(robot.stack.includes('C#'));assert.ok(robot.stack.includes('WPF'));
  assert.ok(robot.description_ru.startsWith('Разрабатываю'));
  assert.equal(new Set(projects.map(p=>p.id)).size,projects.length);
  assert.equal(new Set(web.map(p=>p.sort_order)).size,web.length);
}
for(const file of ['index.html','404.html']){
  const html=read(file);assert.ok(html.includes('trading-robot.js?v=5'));
  const entries=[...html.matchAll(/<script>self\.__next_f\.push\((.*?)\)<\/script>/gs)].map(m=>JSON.parse(m[1])).filter(v=>v[0]===1&&typeof v[1]==='string');
  const text=entries.map(v=>v[1]).join('');assert.ok(text.includes('trading-robot'));
  const lists=[];
  function collect(value){
    if(!value||typeof value!=='object')return;
    if(Array.isArray(value)&&value.some(p=>p?.slug==='web-app-demo')&&value.every(p=>p?.slug))lists.push(value);
    Object.values(value).forEach(collect);
  }
  for(const line of text.split('\n')){
    const raw=line.slice(line.indexOf(':')+1);if(!['[','{'].includes(raw[0]))continue;
    let data;try{data=JSON.parse(raw);}catch{continue;}collect(data);
  }
  assert.equal(lists.length,1);
  const web=lists[0].filter(p=>p.showcase_meta.project_type==='web');
  assert.equal(web[1].slug,'trading-robot','Initial hydration keeps the robot in second position');
  assert.equal(web[0].slug,'calls');assert.equal(web[2].slug,'work-schedule-crm');
  const chunk=read('_next/static/chunks/'+[...new Set(html.match(/app\/page-[a-f0-9]+\.js/g))][0]);
  assert.ok(chunk.includes('"trading-robot"===n.slug?(0,r.jsx)("trading-robot-preview",{locale:a,description:m})'));
}
assert.ok(read('projects/trading-robot/index.html').includes('<trading-robot-preview'));
assert.equal(JSON.parse(read('api/v1/projects/trading-robot/index.html')).sort_order,2);
console.log('Trading robot: second position, four scenes, demo-only orders, confirmed rebuild, manual pause, localization and asset parity passed.');
