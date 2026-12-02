import { ICONS } from './tm-icons.js';
import { renderPreview, stopPreviewLoading } from './preview-styles.js?v=2';
import { projectHeading, projectSummary, DIAGRAM_STYLESHEET } from './project-diagram.js?v=4';

const CSS = new URL('./trading-robot.css?v=1', import.meta.url).href;
const DURATION = 10000;
const FEATURES = [
  ['globe','Два брокера','Two brokers','Альфа PRO + Финам Trade API','Alfa PRO + Finam Trade API'],
  ['layout','Сетка заявок','Order grid','Независимые счета и инструменты','Independent accounts and instruments'],
  ['sync','Обработка исполнений','Execution handling','Сделка → снятие → новая сетка','Fill → cancel → rebuild'],
  ['shield','Восстановление','Recovery','Сверка с брокером и ручная пауза','Broker reconciliation and manual pause'],
];
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const icon=name=>ICONS[name]||'';

class TradingRobotPreview extends HTMLElement {
  static observedAttributes=['locale','description'];
  constructor(){
    super();this.attachShadow({mode:'open'});this.feature=0;this.broker='finam';this.elapsed=0;this.visible=false;this.running=false;this.wanted=true;this.manualPause=false;this.tick=this.tick.bind(this);
  }
  get english(){return this.getAttribute('locale')==='en';}
  text(ru,en){return this.english?en:ru;}
  number(value){return new Intl.NumberFormat(this.english?'en-GB':'ru-RU',{maximumFractionDigits:2}).format(value);}
  levels(anchor=100){return [-4,-2.4,-1,1,2.4,4].map(offset=>({price:Math.round(anchor*(1+offset/100)*100)/100,side:offset<0?'buy':'sell'}));}
  get phase(){return this.elapsed<2500?0:this.elapsed<5500?1:2;}
  get anchor(){return this.feature===2&&this.phase===2?101:100;}

  connectedCallback(){
    this.abort=new AbortController();const options={signal:this.abort.signal};
    this.motion=window.matchMedia('(prefers-reduced-motion: reduce)');this.wanted=!this.motion.matches;
    if(this.motion.matches)this.elapsed=DURATION-1;
    this.shadowRoot.addEventListener('click',event=>{
      const button=event.target.closest('button');if(!button)return;
      if(button.hasAttribute('data-feature'))this.select(Number(button.dataset.feature));
      if(button.hasAttribute('data-broker')&&['finam','alfa'].includes(button.dataset.broker)){this.broker=button.dataset.broker;this.renderScene();}
      if(button.dataset.action==='play'){this.wanted=!this.wanted;this.syncClock();this.updateControls();}
      if(button.dataset.action==='replay'){this.elapsed=this.motion.matches?DURATION-1:0;this.wanted=!this.motion.matches;this.renderScene();this.syncClock();this.updateControls();}
    },options);
    this.shadowRoot.addEventListener('pointerover',event=>{
      const button=event.target.closest('[data-feature]');
      if(button&&event.pointerType!=='touch'&&!button.contains(event.relatedTarget)&&this.feature!==Number(button.dataset.feature))this.select(Number(button.dataset.feature));
    },options);
    this.shadowRoot.addEventListener('keydown',event=>{
      const tab=event.target.closest('[data-feature]');if(!tab)return;
      const key=event.key;let next=this.feature;
      if(key==='ArrowRight')next=(next+1)%4;else if(key==='ArrowLeft')next=(next+3)%4;else if(key==='Home')next=0;else if(key==='End')next=3;else return;
      event.preventDefault();this.select(next);this.shadowRoot.querySelector(`[data-feature="${next}"]`).focus();
    },options);
    this.shadowRoot.addEventListener('change',event=>{
      if(event.target.matches('[data-manual-pause]')){this.manualPause=event.target.checked;this.wanted=false;this.renderScene();this.syncClock();this.updateControls();}
    },options);
    this.shadowRoot.addEventListener('previewstylesready',()=>this.syncClock(),options);
    document.addEventListener('visibilitychange',()=>this.syncClock(),options);
    this.motion.addEventListener('change',()=>{if(this.motion.matches){this.wanted=false;this.elapsed=DURATION-1;this.renderScene();this.syncClock();this.updateControls();}},options);
    this.render();this.observer=new IntersectionObserver(entries=>{this.visible=entries[0].isIntersecting;this.syncClock();},{threshold:.15});this.observer.observe(this);
  }
  disconnectedCallback(){stopPreviewLoading(this.shadowRoot);this.abort?.abort();this.observer?.disconnect();cancelAnimationFrame(this.frame);this.running=false;}
  attributeChangedCallback(name,before,after){if(before!==after&&this.isConnected&&this.abort)this.render();}
  select(index){
    if(!Number.isInteger(index)||index<0||index>=4)return;
    this.feature=index;this.elapsed=this.motion?.matches?DURATION-1:0;this.wanted=!this.motion?.matches;
    this.renderScene();this.syncClock();this.updateControls();
  }
  render(){
    renderPreview(this.shadowRoot,[CSS,DIAGRAM_STYLESHEET],`<div class="preview">
      <div class="case-intro"><details>${projectSummary(this.english)}<p>${escape(this.getAttribute('description')||'')}</p></details><span class="development">${this.text('В разработке','In development')}</span></div>
      ${projectHeading('trading',this.english)}
      <nav class="feature-map" role="tablist" aria-label="${this.text('Возможности торгового робота','Trading robot capabilities')}">${FEATURES.map(([glyph,ru,en,copyRu,copyEn],i)=>`<div class="feature-node"><button type="button" role="tab" id="robot-tab-${i}" data-feature="${i}" aria-controls="robot-panel"><span class="node-icon">${icon(glyph)}</span><strong>${this.text(ru,en)}</strong><small>${this.text(copyRu,copyEn)}</small></button><i class="node-wire"></i></div>`).join('')}</nav>
      <div class="bridge"><span>${icon('down')}</span></div>
      <section class="detail-window" aria-label="${this.text('Сеточный робот: интерактивная схема','Grid robot: interactive diagram')}">
        <header class="app-header"><strong>${icon('layout')}${this.text('Сеточный робот','Grid trading robot')}</strong><div class="brokers" role="group" aria-label="${this.text('Брокер в макете','Preview broker')}"><button type="button" data-broker="finam">${this.text('Финам','Finam')}</button><button type="button" data-broker="alfa">${this.text('Альфа','Alfa')}</button></div><span class="demo">DEMO · WINDOWS</span></header>
        <div class="app-layout"><aside><strong>${this.text('Демо-счёт','Demo account')}</strong><span>DEMO-01</span><strong>${this.text('Инструмент','Instrument')}</strong><span>DEMO</span><span class="data-label">${this.text('Условные значения','Illustrative values')}</span><div class="technical"><b>C# / .NET 10</b><span>WPF · SQLite</span></div></aside><section id="robot-panel" role="tabpanel" class="scene"></section></div>
        <footer class="app-footer"><span>${icon('shield')}${this.text('Вымышленные данные · реальные заявки не отправляются','Fictional data · no real orders are sent')}</span><span data-state></span></footer>
      </section>
      <div class="playback"><span class="counter"></span><div class="progress"><i></i></div><button type="button" class="tool" data-action="replay" title="${this.text('Повторить анимацию','Replay animation')}" aria-label="${this.text('Повторить анимацию робота','Replay robot animation')}">${icon('replay')}</button><button type="button" class="tool" data-action="play"></button></div>
    </div>`,this.english);
    this.renderScene();this.updateControls();
  }
  flow(labels){return `<ol class="process">${labels.map((label,i)=>`<li data-phase="${i}"><b>${i+1}</b><span>${label}</span>${i<labels.length-1?`<i>${icon('right')}</i>`:''}</li>`).join('')}</ol>`;}
  heading(ru,en){return `<h3>${this.text(ru,en)}</h3>`;}
  connection(){
    return this.heading('Единый движок для двух брокеров','One engine, two brokers')+this.flow([this.broker==='finam'?'Finam Trade API · gRPC':'Alfa PRO API · WebSocket',this.text('Адаптер брокера','Broker adapter'),this.text('Сеточный движок','Grid engine'),this.text('Рабочее окно WPF','WPF workspace')])+`<div class="architecture"><div><h4>${this.text('Потоковые данные','Streaming data')}</h4><p>${this.text('Котировки, состояния заявок и исполнения поступают от выбранного брокера. Приём команды не считается исполнением сделки.','Quotes, order states and fills arrive from the selected broker. An accepted command is not treated as an executed trade.')}</p><div class="stream"><i></i><span>${this.broker==='finam'?'gRPC':'WebSocket'}</span>${icon('right')}<strong>${this.text('Котировки / исполнения','Quotes / fills')}</strong></div></div><div><h4>${this.text('Независимые рабочие инструменты','Independent workspaces')}</h4><table><thead><tr><th>${this.text('Счёт','Account')}</th><th>${this.text('Инструмент','Instrument')}</th><th>${this.text('Сетка','Grid')}</th></tr></thead><tbody><tr><td>DEMO-01</td><td>DEMO A</td><td>${this.text('Активна','Active')}</td></tr><tr><td>DEMO-02</td><td>DEMO B</td><td>${this.text('Пауза','Paused')}</td></tr></tbody></table><p class="muted">${this.text('Настройки и состояние сохраняются отдельно для каждой сетки.','Settings and state are stored separately for each grid.')}</p></div></div>`;
  }
  chart(){
    const anchor=this.anchor;
    const levels=this.levels(anchor);
    const y=price=>245-(price-94)*17;
    const points=[98.8,99.2,98.9,99.8,99.5,100,99.7,100.3,100.1,100.7,100.4,101];
    const count=Math.max(2,Math.min(points.length,Math.floor(this.elapsed/800)+2));
    return `<svg class="market-chart" viewBox="0 0 640 260" role="img" aria-label="${this.text('Условная цена и лимитные уровни сетки','Illustrative price and limit order levels')}">${[96,98,100,102,104,106].map(value=>`<line x1="15" x2="540" y1="${y(value)}" y2="${y(value)}" stroke="#e1e9ed"/><text x="550" y="${y(value)+4}">${this.number(value)}</text>`).join('')}${levels.map(level=>`<line x1="15" x2="540" y1="${y(level.price)}" y2="${y(level.price)}" stroke="${level.side==='buy'?'#268d77':'#cf5471'}" stroke-dasharray="5 5"/><text x="590" y="${y(level.price)+4}" fill="${level.side==='buy'?'#268d77':'#cf5471'}">${this.number(level.price)}</text>`).join('')}<line x1="15" x2="540" y1="${y(anchor)}" y2="${y(anchor)}" stroke="#b08a23"/><polyline points="${points.slice(0,count).map((price,i)=>`${15+i*44},${y(price)}`).join(' ')}" fill="none" stroke="#3267b9" stroke-width="2.5"/><circle cx="${15+(count-1)*44}" cy="${y(points[count-1])}" r="4" fill="#3267b9"/></svg>`;
  }
  grid(execution=false){
    const phase=this.phase;
    const status=execution?phase===0?this.text('Подтверждена сделка · 1 лот по 101','Fill confirmed · 1 lot at 101'):phase===1?this.text('Снятие 5 оставшихся заявок','Cancelling the 5 remaining orders'):this.text('Новая сетка от последней сделки','New grid anchored to the last fill'):this.text('Лимитные уровни вокруг опорной цены','Limit levels around the anchor price');
    return this.heading(execution?'Перестроение только после подтверждения':'Покупка и продажа по уровням',execution?'Rebuild after confirmation':'Buy and sell limit levels')+`<div class="grid-status"><strong>${status}</strong><span>${this.text('Опорная цена','Anchor')}: ${this.number(this.anchor)}</span></div><div class="grid-workspace"><div><div class="chart-legend"><span class="buy">${this.text('Покупка','Buy')}</span><span class="sell">${this.text('Продажа','Sell')}</span><span>${this.text('Условная цена','Illustrative price')}</span></div>${this.chart()}</div><div class="orders"><h4>${this.text('Уровни сетки','Grid levels')}</h4><table><thead><tr><th>${this.text('Сторона','Side')}</th><th>${this.text('Цена','Price')}</th><th>${this.text('Статус','State')}</th></tr></thead><tbody>${this.levels(this.anchor).map(level=>`<tr><td class="${level.side}">${level.side==='buy'?this.text('Купить','Buy'):this.text('Продать','Sell')}</td><td>${this.number(level.price)}</td><td>${execution&&phase<2?(level.price===101?this.text('Исполнена','Filled'):phase===1?this.text('Снята','Cancelled'):this.text('Активна','Active')):this.text('Активна','Active')}</td></tr>`).join('')}</tbody></table></div></div>${execution?this.flow([this.text('Исполнение учтено','Fill recorded'),this.text('Старые заявки сняты','Old orders cancelled'),this.text('Новые уровни выставлены','New levels placed')]):`<div class="settings-strip"><span>${this.text('Отступы','Offsets')}: 1% / 2,4% / 4%</span><span>${this.text('Объём уровня','Level size')}: 1 ${this.text('лот','lot')}</span><span>Long / Short</span></div>`}`;
  }
  recovery(){
    return this.heading('Сверка состояния перед продолжением','Reconcile before resuming')+this.flow(['SQLite',this.text('Данные брокера','Broker snapshot'),this.text('Проверка заявок и позиции','Orders and position check'),this.text('Продолжение сетки','Resume grid')])+`<div class="architecture"><div><h4>${this.text('Сохранённое состояние','Persisted state')}</h4><dl><div><dt>${this.text('Последняя сделка','Last fill')}</dt><dd>101</dd></div><div><dt>${this.text('Позиция','Position')}</dt><dd>9 ${this.text('лотов','lots')}</dd></div><div><dt>${this.text('Источник истины','Source of truth')}</dt><dd>${this.text('Подтверждённые данные брокера','Confirmed broker data')}</dd></div></dl><label class="pause-setting"><input type="checkbox" data-manual-pause${this.manualPause?' checked':''}>${this.text('Ручная пауза','Manual pause')}</label></div><div><h4>${this.text('Результат сверки','Reconciliation result')}</h4><span class="recovery-result">${icon('shield')}${this.manualPause?this.text('Пауза сохранена — заявок нет','Manual pause retained — no new orders'):this.phase<2?this.text('Ожидание подтверждения данных','Waiting for confirmed data'):this.text('Состояние сверено — сетка продолжена','State reconciled — grid resumed')}</span><p>${this.text('Неизвестный результат команды проверяется, а не отправляется повторно вслепую. Другие счета и инструменты не затрагиваются.','An unknown command outcome is reconciled, not blindly resubmitted. Other accounts and instruments remain unaffected.')}</p><div class="support">${this.text('Журнал операций · лицензирование · обновления','Operation log · licensing · updates')}</div></div></div>`;
  }
  renderScene(){
    const scene=this.shadowRoot.querySelector('.scene');if(!scene)return;
    scene.innerHTML=this.feature===0?this.connection():this.feature===3?this.recovery():this.grid(this.feature===2);
    scene.setAttribute('aria-labelledby',`robot-tab-${this.feature}`);
    this.shadowRoot.querySelectorAll('[data-feature]').forEach(button=>{const selected=Number(button.dataset.feature)===this.feature;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;});
    this.shadowRoot.querySelectorAll('[data-broker]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.broker===this.broker)));
    this.shadowRoot.querySelector('.counter').textContent=`0${this.feature+1} / 04`;
    this.shadowRoot.querySelector('[data-state]').textContent=this.text(FEATURES[this.feature][1],FEATURES[this.feature][2]);
    this.style.setProperty('--progress',String(this.elapsed/DURATION));
  }
  updateControls(){const button=this.shadowRoot.querySelector('[data-action="play"]');if(!button)return;const label=this.wanted?this.text('Остановить анимацию робота','Pause robot animation'):this.text('Продолжить анимацию робота','Play robot animation');button.innerHTML=icon(this.wanted?'pause':'play');button.setAttribute('aria-label',label);button.title=label;}
  syncClock(){const run=this.wanted&&this.visible&&!document.hidden&&this.isConnected&&!this.shadowRoot.querySelector('[data-preview-content][hidden]');this.setAttribute('data-running',String(run));if(run===this.running)return;this.running=run;cancelAnimationFrame(this.frame);if(run){this.lastTime=performance.now();this.frame=requestAnimationFrame(this.tick);}}
  tick(now){
    if(!this.running)return;const before=Math.floor(this.elapsed/650);this.elapsed+=Math.min(Math.max(0,now-this.lastTime),100);this.lastTime=now;
    if(this.elapsed>=DURATION){this.feature=(this.feature+1)%4;this.elapsed=0;this.renderScene();}
    else if(before!==Math.floor(this.elapsed/650))this.renderScene();
    this.style.setProperty('--progress',String(this.elapsed/DURATION));this.frame=requestAnimationFrame(this.tick);
  }
}
if(!customElements.get('trading-robot-preview'))customElements.define('trading-robot-preview',TradingRobotPreview);
