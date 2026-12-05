const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
for(const [name,className,project,agentIndex] of [['dental','DentalCrmPreview','dental',2],['shifts','ShiftsCrmPreview','horecavent',4]]){
  const source=read(`project-previews/${name}-crm.js`);
  const context=vm.createContext({HTMLElement:class{attachShadow(){}},customElements:{get:()=>true},URL,Intl,atob,document:{hidden:false},cancelAnimationFrame:()=>{}});
  vm.runInContext(source
    .replace(`import { ICONS } from './${name}-icons.js';`,read(`project-previews/${name}-icons.js`).replace('export const ICONS','const ICONS'))
    .replace(/import '\.\/crm-agents\.js\?v=8';/,'')
    .replace("import { renderPreview, stopPreviewLoading } from './preview-styles.js?v=2';",'const renderPreview=(root,urls,markup)=>{root.innerHTML=markup;};const stopPreviewLoading=()=>{};')
    .replace("import { projectHeading, projectSummary, DIAGRAM_STYLESHEET } from './project-diagram.js?v=11';",require('./project-diagram-fixture.cjs'))
    .replaceAll('import.meta.url',`'https://example.com/${name}-crm.js'`)+`\nthis.Preview=${className};`,context);
  const preview=new context.Preview();
  const attrs={locale:'ru'};
  preview.getAttribute=key=>attrs[key]||null;
  preview.shadowRoot={innerHTML:'',querySelector:()=>null};
  preview.renderScene=()=>{};
  preview.updatePlayButton=()=>{};
  preview.render();
  assert.ok(!preview.shadowRoot.innerHTML.includes('<crm-agent-workflow'),'No duplicated always-visible AI block');
  assert.ok(preview.shadowRoot.innerHTML.includes('data-agent-slide hidden'));
  const story=preview.projectStory();
  assert.equal((story.match(/data-story="/g)||[]).length,name==='dental'?6:5);
  const stages=[...story.matchAll(/<button[^>]*data-story="(\d)"[^>]*>(.*?)<\/button>/gs)];
  assert.ok(stages[agentIndex][2].includes('ИИ-агенты'));
  if(name==='dental') assert.ok(stages[agentIndex+1][2].includes('Производство'));
  else assert.ok(stages[agentIndex-1][2].includes('База знаний'));
  let mounts=0,unmounts=0,markup='';
  const agent={dataset:{},hidden:true,querySelector:()=>markup?{}:null,replaceChildren(){if(markup)unmounts++;markup='';},set innerHTML(value){markup=value;mounts++;}};
  const crm={hidden:false};const playback={hidden:false};const panel={setAttribute(){}};
  const buttons=Array.from({length:name==='dental'?6:5},(_,i)=>({dataset:{story:String(i)},attributes:{},setAttribute(key,value){this.attributes[key]=value;}}));
  const nodes={'[data-agent-slide]':agent,'[data-crm-slide]':crm,'.playback':playback,'.workflow-stage':panel};
  preview.shadowRoot={querySelector:key=>nodes[key]||null,querySelectorAll:()=>buttons};
  preview.setPlaying=value=>{preview.requestedPlay=value;};
  preview.motion={matches:true};
  preview.style={setProperty(){}};
  if(name==='shifts') preview.render=()=>{throw new Error('Stage navigation must preserve the story DOM and browser scroll anchor');};
  preview.onClick({target:{closest:key=>key==='button[data-story]'?{dataset:{story:String(agentIndex)}}:null}});
  assert.equal(preview.storyStage,agentIndex);
  assert.equal(preview.requestedPlay,false,'Regular CRM autoplay stops on the AI stage');
  assert.equal(agent.hidden,false);assert.equal(crm.hidden,true);
  assert.ok(markup.includes(`project="${project}"`));
  assert.equal(mounts,1);
  assert.equal(buttons[agentIndex].attributes['aria-pressed'],'true');
  preview.selectStory(agentIndex);
  assert.equal(mounts,1,'Selecting the same stage does not restart the agents');
  preview.isConnected=true;preview.visible=true;preview.dataset={};preview.requestedPlay=true;
  preview.syncClock();
  assert.equal(preview.running,false,'The hidden CRM cannot resume behind the agents');
  preview.selectStory(name==='shifts'?1:3);
  assert.equal(agent.hidden,true);assert.equal(crm.hidden,false);
  assert.equal(markup,'');assert.equal(unmounts,1,'Leaving the stage disconnects agent timers and listeners');
  if(name==='dental') assert.equal(preview.index,2,'Production opens the production page');
  else {
    assert.equal(preview.accessRole,'manager');
    assert.ok(!story.includes('Результат'));
  }
  if(name==='shifts') {
    preview.selectStory(0);
    assert.equal(crm.hidden,true);
    assert.equal(playback.hidden,true);
    assert.ok(markup.includes('sheets-grid'));
    assert.ok(markup.includes('Google Таблиц'));
    preview.selectStory(2);
    assert.ok(markup.includes('view="storage"'));
    assert.equal(playback.hidden,true);
    preview.selectStory(3);
    assert.ok(markup.includes('view="knowledge"'));
    preview.selectStory(4);
    assert.ok(!markup.includes('view="knowledge"'));
  }
  if(name==='dental') {
    preview.selectStory(1); assert.ok(markup.includes('view="knowledge"'));
    preview.selectStory(2); assert.ok(!markup.includes('view="knowledge"'));
  }
  const before=preview.storyStage;
  for(const bad of [-1,name==='dental'?6:5,NaN,1.5]){preview.selectStory(bad);assert.equal(preview.storyStage,before);}
  attrs.locale='en';assert.ok(preview.projectStory().includes('AI agents'));
  assert.ok(preview.agentSlide().includes('locale="en"'));
  assert.equal(source,fs.readFileSync(path.resolve(root,`../apps/frontend/public/project-previews/${name}-crm.js`),'utf8'));
  assert.ok(source.includes('[STYLESHEET, STAGES_STYLESHEET, DIAGRAM_STYLESHEET]'),'Stage styles are part of the loading gate');
}
const css=read('project-previews/crm-stages.css');
assert.equal(css,fs.readFileSync(path.resolve(root,'../apps/frontend/public/project-previews/crm-stages.css'),'utf8'));
assert.ok(css.includes('[hidden] { display:none!important; }'));
assert.ok(css.includes('overflow-x:auto'),'Five stages remain readable on small viewports');
assert.ok(css.includes('grid-template-columns:repeat(5,minmax(0,1fr))'));
console.log('CRM stages: AI placement, conditional slides, mount cleanup, paused background playback, roles and localization passed.');

const agentImport = name => read(`project-previews/${name}-crm.js`).match(/import '(.*crm-agents\.js\?v=\d+)';/)[1];
assert.equal(agentImport('dental'), agentImport('shifts'), 'Shared custom element must load one version regardless of project load order');
