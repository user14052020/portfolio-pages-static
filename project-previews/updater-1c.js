import { ICONS } from './tm-icons.js';
import { renderPreview, stopPreviewLoading } from './preview-styles.js?v=2';
import { projectHeading, projectSummary, DIAGRAM_STYLESHEET } from './project-diagram.js?v=10';

const CSS = new URL('./updater-1c.css?v=2', import.meta.url).href;
const DURATION = 8000;
const STEPS = [
  ['shield', 'Проверка доступа', 'Access checks', 'Поддержка, пароль и сеансы', 'Support, password and sessions'],
  ['search', 'Выбор версии', 'Release selection', 'Следующий релиз с сервера', 'Next release from the server'],
  ['database', 'Резервная копия', 'Database backup', 'Сохранение базы до изменений', 'Save the database before changes'],
  ['sync', 'Обновление', 'Configuration update', 'C#-агент и пакетный запуск 1С', 'C# agent and 1C batch commands'],
];
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const icon = name => ICONS[name] || '';

class Updater1cPreview extends HTMLElement {
  static observedAttributes = ['locale', 'description'];
  constructor() {
    super(); this.attachShadow({mode:'open'}); this.step=0; this.elapsed=0;
    this.scenario='active'; this.visible=false; this.running=false; this.wanted=true; this.tick=this.tick.bind(this);
  }
  get english() { return this.getAttribute('locale') === 'en'; }
  text(ru,en) { return this.english ? en : ru; }
  get phase() { return Math.min(2, Math.floor(this.elapsed / 2400)); }
  get blocked() { return this.scenario==='inactive' || this.scenario==='backup-error' && this.step>=2; }
  nextRelease(current, releases) { return releases.filter(v=>Number.isInteger(v)&&v>current).sort((a,b)=>a-b)[0] ?? null; }

  connectedCallback() {
    this.abort=new AbortController(); const options={signal:this.abort.signal};
    this.motion=window.matchMedia('(prefers-reduced-motion: reduce)'); this.wanted=!this.motion.matches;
    if(this.motion.matches)this.elapsed=DURATION-1;
    this.shadowRoot.addEventListener('click', event=>{
      const button=event.target.closest('button'); if(!button)return;
      if(button.hasAttribute('data-step'))this.select(Number(button.dataset.step));
      if(button.dataset.action==='replay'){this.elapsed=this.motion.matches?DURATION-1:0;this.wanted=!this.motion.matches;this.renderScene();this.syncClock();this.updateControls();}
      if(button.dataset.action==='play'){this.wanted=!this.wanted;this.syncClock();this.updateControls();}
    },options);
    this.shadowRoot.addEventListener('pointerover',event=>{
      const button=event.target.closest('[data-step]');
      if(button&&event.pointerType!=='touch'&&!button.contains(event.relatedTarget)&&this.step!==Number(button.dataset.step))this.select(Number(button.dataset.step));
    },options);
    this.shadowRoot.addEventListener('keydown',event=>{
      if(!event.target.closest('[data-step]'))return;
      let next=this.step;
      if(event.key==='ArrowRight')next=(next+1)%4;else if(event.key==='ArrowLeft')next=(next+3)%4;else if(event.key==='Home')next=0;else if(event.key==='End')next=3;else return;
      event.preventDefault();this.select(next);this.shadowRoot.querySelector(`[data-step="${next}"]`).focus();
    },options);
    this.shadowRoot.addEventListener('change',event=>{
      if(event.target.matches('[data-scenario]'))this.setScenario(event.target.value);
    },options);
    this.shadowRoot.addEventListener('previewstylesready',()=>this.syncClock(),options);
    document.addEventListener('visibilitychange',()=>this.syncClock(),options);
    this.motion.addEventListener('change',()=>{
      if(this.motion.matches){this.wanted=false;this.elapsed=DURATION-1;this.renderScene();this.updateControls();this.syncClock();}
    },options);
    this.render();
    this.observer=new IntersectionObserver(entries=>{this.visible=entries[0].isIntersecting;this.syncClock();},{threshold:.15});this.observer.observe(this);
  }
  disconnectedCallback(){stopPreviewLoading(this.shadowRoot);this.abort?.abort();this.observer?.disconnect();cancelAnimationFrame(this.frame);this.running=false;}
  attributeChangedCallback(name,before,after){if(before!==after&&this.isConnected&&this.abort)this.render();}
  select(index){
    if(!Number.isInteger(index)||index<0||index>3)return;
    this.step=index;this.elapsed=this.motion?.matches?DURATION-1:0;this.wanted=!this.motion?.matches;
    this.renderScene();this.syncClock();this.updateControls();
  }
  setScenario(value){
    if(!['active','inactive','backup-error'].includes(value))return;
    this.scenario=value;this.wanted=false;this.elapsed=DURATION-1;this.renderScene();this.syncClock();this.updateControls();
  }
  render(){
    renderPreview(this.shadowRoot,[CSS,DIAGRAM_STYLESHEET],`<div class="preview">
      <div class="case-intro"><details>${projectSummary(this.english)}<p>${esc(this.getAttribute('description')||'')}</p></details><a href="https://primasoft.md/" target="_blank" rel="noopener noreferrer">${this.text('Открыть сайт','Visit website')}${icon('external')}</a></div>
      ${projectHeading('updater',this.english)}
      <nav class="feature-map" role="tablist" aria-label="${this.text('Этапы обновления 1С','1C update stages')}">${STEPS.map(([glyph,ru,en,copyRu,copyEn],i)=>`<div class="feature-node"><button type="button" role="tab" id="updater-tab-${i}" data-step="${i}" aria-controls="updater-panel"><span class="node-icon">${icon(glyph)}</span><strong>${this.text(ru,en)}</strong><small>${this.text(copyRu,copyEn)}</small></button><i class="node-wire" aria-hidden="true"></i></div>`).join('')}</nav>
      <div class="bridge" aria-hidden="true"><span>${icon('down')}</span></div>
      <section class="detail-window"><header class="app-header"><strong>${icon('sync')}Primasoft Updater</strong><span>C# / .NET 10 / ${this.text('1С','1C')}</span><label>${this.text('Сценарий','Scenario')}<select data-scenario aria-label="${this.text('Сценарий демонстрации','Demo scenario')}"><option value="active"${this.scenario==='active'?' selected':''}>${this.text('Штатное обновление','Successful update')}</option><option value="inactive"${this.scenario==='inactive'?' selected':''}>${this.text('Поддержка неактивна','Support inactive')}</option><option value="backup-error"${this.scenario==='backup-error'?' selected':''}>${this.text('Ошибка резервной копии','Backup failed')}</option></select></label></header>
      <section class="scene" id="updater-panel" role="tabpanel" tabindex="0"></section>
      <footer class="app-footer">${icon('shield')}${this.text('Демо-данные · реальные базы и файлы не изменяются','Sample data · no real databases or files are modified')}</footer></section>
      <div class="playback"><span class="counter"></span><div class="progress"><i></i></div><button type="button" class="tool" data-action="replay" title="${this.text('Повторить этап','Replay stage')}" aria-label="${this.text('Повторить этап','Replay stage')}">${icon('replay')}</button><button type="button" class="tool" data-action="play"></button></div>
    </div>`,this.english);
    this.renderScene();this.updateControls();
  }
  flow(items){return `<ol class="process">${items.map(([glyph,label,copy],i)=>`<li class="${i===this.phase?'active':''}"><span class="process-icon">${icon(glyph)}</span><strong>${label}</strong><small>${copy}</small>${i<items.length-1?`<i>${icon('right')}</i>`:''}</li>`).join('')}</ol>`;}
  stage(){
    const t=(ru,en)=>this.text(ru,en);
    if(this.scenario==='inactive')return `<h3>${t('Без активной поддержки агент не запускается','The agent requires active support')}</h3>${this.flow([['user',t('Учётная запись','Account'),t('Проверка через API','API validation')],['shield',t('Поддержка неактивна','Support inactive'),t('Обновление недоступно','Update unavailable')],['sync',t('Запуск заблокирован','Launch blocked'),t('База остаётся без изменений','Database remains unchanged')]])}<div class="notice warning">${icon('shield')}${t('Свяжитесь с поддержкой Primasoft. Задание на обновление не создаётся.','Contact Primasoft support. No update job is created.')}</div>`;
    if(this.step===0)return `<h3>${t('Проверки до запуска фонового агента','Preflight checks before the background agent starts')}</h3>${this.flow([['user',t('Обработка 1С','1C data processor'),t('Выбор фирмы и учётной записи','Company and account selection')],['globe','API Primasoft',t('Активность поддержки','Support subscription status')],['shield',t('Готовность базы','Database readiness'),t('Пароль и другие сеансы','Password and other sessions')]])}<dl><div><dt>${t('Поддержка','Support')}</dt><dd>${t('Активна','Active')}</dd></div><div><dt>${t('Пароль пользователя 1С','1C user password')}</dt><dd>${t('Проверен до запуска','Validated before launch')}</dd></div><div><dt>${t('Другие сеансы','Other sessions')}</dt><dd>0</dd></div></dl><p class="note">${t('Текущий сеанс закрывается обработкой после передачи задания агенту. Дополнительные подключения блокируют запуск.','The data processor closes the current session after handing the job to the agent. Other connections block the launch.')}</p>`;
    if(this.step===1){const next=this.nextRelease(30248,[30250,30247,30249]);return `<h3>${t('Последовательное обновление без пропуска релизов','Sequential updates without skipping releases')}</h3>${this.flow([['database',t('Текущая версия','Installed version'),'30248'],['search',t('Каталог релизов','Release catalog'),'30247 / 30249 / 30250'],['package',t('Следующий релиз','Next release'),String(next)]])}<table><thead><tr><th>${t('Версия','Version')}</th><th>${t('Результат сравнения','Comparison result')}</th></tr></thead><tbody><tr><td>30247</td><td>${t('Старее установленной','Older than installed')}</td></tr><tr class="selected"><td>30249</td><td>${t('Выбрана минимальная версия выше текущей','Lowest version newer than installed')}</td></tr><tr><td>30250</td><td>${t('Следующий шаг обновления','A later update step')}</td></tr></tbody></table><p class="note">${t('1С выбирает релиз, C#-агент повторно получает его через backend. Если новых версий нет, запуск не требуется.','1C selects the release; the C# agent requests that exact release again through the backend. No launch is needed when the installation is up to date.')}</p>`;}
    if(this.step===2)return `<h3>${t('Резервная копия прежде, чем менять конфигурацию','Back up before modifying the configuration')}</h3>${this.flow([['database',t('Информационная база','Information database'),t('Пакетный запуск Конфигуратора','Batch-mode Designer')],['layers',t('Выгрузка .dt','Export .dt'),'/DumpIB'],['shield',this.scenario==='backup-error'?t('Копия не создана','Backup failed'):t('Копия проверена','Backup verified'),t('Проверка файла','File validation')]])}<div class="notice ${this.scenario==='backup-error'?'warning':'success'}">${icon('shield')}${this.scenario==='backup-error'?t('Ошибка копии: скачивание и обновление не выполняются. Предыдущий backup сохранён.','Backup failed: download and update do not run. The previous backup is retained.'):t('Новая копия создана. Только после этого удаляется предыдущая копия и продолжается обновление.','The new backup exists. Only then is the previous backup removed and the update allowed to continue.')}</div><p class="note">${t('Фоновый агент запускает штатные команды 1С и записывает длительность, результат и вывод процесса в журнал.','The background agent runs standard 1C commands and logs their duration, result and output.')}</p>`;
    if(this.scenario==='backup-error')return `<h3>${t('Обновление остановлено до изменения базы','Update stopped before modifying the database')}</h3><div class="notice warning">${icon('shield')}${t('Нет успешной резервной копии. Конфигурация не изменена, причина записана в журнал.','No successful backup. The configuration is unchanged; the cause is recorded in the log.')}</div>`;
    return `<h3>${t('От выбранного файла до перезапуска 1С','From the selected release to restarting 1C')}</h3>${this.flow([['globe',t('Загрузка по HTTPS','HTTPS download'),t('Временная ссылка от backend','Temporary backend link')],['sync',t('Пакетное обновление','Batch update'),'/LoadCfg · /UpdateDBCfg'],['check',t('Перезапуск 1С','Restart 1C'),this.phase===2?t('Версия 30249 установлена','Version 30249 installed'):t('После успешного завершения','After successful completion')]])}<div class="operation"><strong>${t('Применение конфигурации','Applying configuration')}</strong><span>${Math.round((this.phase+1)/3*100)}%</span><i><b style="width:${(this.phase+1)/3*100}%"></b></i></div><p class="note">${t('Для .cf используется /LoadCfg, для .cfu — /UpdateCfg. Агент получает только выбранный релиз и проверяет ответ сервера.','Uses /LoadCfg for .cf and /UpdateCfg for .cfu. The agent requests only the selected release and validates the server response.')}</p>`;
  }
  journal(){
    const done=this.phase===2;
    const rows=this.blocked?[[this.text('Проверка условий','Preconditions'),this.text('Остановлено','Stopped')],[this.text('Конфигурация','Configuration'),this.text('Без изменений','Unchanged')]]:[[this.text('Этап','Stage'),this.text(STEPS[this.step][1],STEPS[this.step][2])],[this.text('Состояние','State'),done?this.text('Выполнено','Completed'):this.text('Выполняется','Running')]];
    return `<aside class="journal"><h4>${icon('list')}${this.text('Журнал агента','Agent log')}</h4>${rows.map(([key,value])=>`<div><span>${key}</span><strong>${value}</strong></div>`).join('')}<p>JSONL · ${this.text('локально','local')}<br/>API · ${this.text('сервер поддержки','support server')}</p></aside>`;
  }
  renderScene(){
    const scene=this.shadowRoot.querySelector('.scene');if(!scene)return;
    scene.innerHTML=`<div class="stage-content">${this.stage()}</div>${this.journal()}`;
    scene.setAttribute('aria-labelledby',`updater-tab-${this.step}`);
    this.shadowRoot.querySelectorAll('[data-step]').forEach(button=>{const selected=Number(button.dataset.step)===this.step;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;});
    this.shadowRoot.querySelector('.counter').textContent=`0${this.step+1} / 04`;
    this.style.setProperty('--progress',String(this.elapsed/DURATION));
  }
  updateControls(){const button=this.shadowRoot.querySelector('[data-action="play"]');if(!button)return;const label=this.wanted?this.text('Остановить анимацию','Pause animation'):this.text('Продолжить анимацию','Play animation');button.innerHTML=icon(this.wanted?'pause':'play');button.title=label;button.setAttribute('aria-label',label);}
  syncClock(){const run=this.wanted&&this.visible&&!document.hidden&&this.isConnected&&!this.shadowRoot.querySelector('[data-preview-content][hidden]');this.setAttribute('data-running',String(run));if(run===this.running)return;this.running=run;cancelAnimationFrame(this.frame);if(run){this.lastTime=performance.now();this.frame=requestAnimationFrame(this.tick);}}
  tick(now){
    if(!this.running)return;const phase=this.phase;this.elapsed+=Math.min(Math.max(0,now-this.lastTime),100);this.lastTime=now;
    if(this.elapsed>=DURATION){this.step=(this.step+1)%4;this.elapsed=0;this.renderScene();}else if(phase!==this.phase)this.renderScene();
    this.style.setProperty('--progress',String(this.elapsed/DURATION));this.frame=requestAnimationFrame(this.tick);
  }
}
if(!customElements.get('updater-1c-preview'))customElements.define('updater-1c-preview',Updater1cPreview);
