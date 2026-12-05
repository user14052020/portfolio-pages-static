import { ICONS } from './dental-icons.js';
import { renderPreview, stopPreviewLoading } from './preview-styles.js?v=2';

const STYLESHEET = new URL('./crm-agents.css?v=3', import.meta.url).href;
const STEP_MS = 2200;
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
const icon = name => ICONS[name] || '';
const MATERIALS = [
  {object:'HV-204', file:'HV-204-before.jpg', kind:['Фото объекта', 'Site photo'], shared:true},
  {object:'HV-204', file:'HV-204-report-2026-11.pdf', kind:['Ранее согласованный отчёт', 'Previously approved report'], shared:true},
  {object:'HV-205', file:'HV-205-work.pdf', kind:['Материалы объекта', 'Site materials'], shared:false},
  {object:'HV-901', file:'HV-901-report.pdf', kind:['Другой заказчик', 'Another client'], shared:true},
];
const ROLE_OBJECTS = {worker:['HV-204'], manager:['HV-204','HV-205'], client:['HV-204']};

class CrmAgentWorkflow extends HTMLElement {
  static observedAttributes = ['locale', 'project', 'view'];

  constructor() {
    super();
    this.attachShadow({mode:'open'});
    this.stage = 0;
    this.corrected = false;
    this.confirmed = false;
    this.conflict = false;
    this.draftRuns = 0;
    this.checkRuns = 0;
    this.revision = 0;
    this.checkedRevision = -1;
    this.elapsed = 0;
    this.visible = false;
    this.running = false;
    this.wanted = true;
    this.storageRole = 'worker';
    this.tick = this.tick.bind(this);
  }

  get english() { return this.getAttribute('locale') === 'en'; }
  get knowledge() { return this.getAttribute('view') === 'knowledge'; }
  get dental() { return this.getAttribute('project') !== 'horecavent'; }
  text(ru, en) { return this.english ? en : ru; }
  get issue() {
    if (this.knowledge || this.corrected) return '';
    if (!this.dental) return this.text('Нет фото после работ. Добавьте его к объекту.', 'The after-work photo is missing. Attach it to the site record.');
    return this.conflict
      ? this.text('В заявке A2, в примечании A3. Какой цвет согласован?', 'The request says A2, but the note says A3. Which shade is approved?')
      : this.text('Не указан идентификатор случая. К какому случаю относится наряд?', 'The case ID is missing. Which case does this order belong to?');
  }

  connectedCallback() {
    this.abort = new AbortController();
    const options = {signal:this.abort.signal};
    this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.wanted = !this.motion.matches;
    if (this.motion.matches) this.select(this.knowledge ? 3 : 2, false);
    this.shadowRoot.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-stage')) this.select(Number(button.dataset.stage));
      if (button.hasAttribute('data-storage-role')) this.selectStorageRole(button.dataset.storageRole);
      if (button.dataset.action === 'next') this.select(Math.min(3, this.stage + 1));
      if (button.dataset.action === 'resolve') this.resolve();
      if (button.dataset.action === 'confirm') this.confirm();
      if (button.dataset.action === 'restart') this.restart();
      if (button.dataset.action === 'play') { this.wanted = !this.wanted; this.syncClock(); this.updateControls(); }
    }, options);
    this.shadowRoot.addEventListener('change', event => {
      if (event.target.matches('[data-scenario]')) { this.conflict = event.target.value === 'conflict'; this.restart(); }
    }, options);
    this.shadowRoot.addEventListener('previewstylesready', () => this.syncClock(), options);
    document.addEventListener('visibilitychange', () => this.syncClock(), options);
    this.motion.addEventListener('change', () => {
      if (this.motion.matches) { this.wanted = false; this.syncClock(); this.updateControls(); }
    }, options);
    this.render();
    this.observer = new IntersectionObserver(entries => {
      this.visible = entries[0].isIntersecting;
      this.syncClock();
    }, {threshold:.2});
    this.observer.observe(this);
  }

  disconnectedCallback() {
    stopPreviewLoading(this.shadowRoot);
    this.abort?.abort();
    this.observer?.disconnect();
    cancelAnimationFrame(this.frame);
    this.running = false;
  }

  attributeChangedCallback(name, before, after) {
    if (before !== after && this.isConnected && this.abort) this.render();
  }

  select(stage, manual = true) {
    if (!Number.isInteger(stage) || stage < 0 || stage > 3) return;
    if (this.knowledge) {
      this.stage = stage; this.elapsed = 0;
      if (manual || stage === 3) this.wanted = false;
      if (this.isConnected && this.abort) { this.updateKnowledge(); this.syncClock(); }
      return;
    }
    if (stage >= 1 && !this.draftRuns) this.draftRuns = 1;
    if (stage >= 2 && this.checkedRevision !== this.revision) {
      this.checkRuns++;
      this.checkedRevision = this.revision;
    }
    this.stage = stage === 3 && this.issue ? 2 : stage;
    this.elapsed = 0;
    if (manual || (this.stage === 2 && this.issue) || this.stage === 3) this.wanted = false;
    if (this.isConnected && this.abort) { this.update(); this.syncClock(); }
  }

  resolve() {
    if (this.stage !== 2 || !this.issue) return;
    this.corrected = true;
    this.revision++;
    this.select(2, false);
    if (this.motion.matches) this.select(3);
    else { this.wanted = true; this.syncClock(); this.updateControls(); }
  }

  confirm() {
    if (this.stage !== 3 || this.issue || !this.draftRuns || this.checkedRevision !== this.revision) return;
    this.confirmed = true;
    this.wanted = false;
    this.update();
    this.syncClock();
  }

  restart() {
    if (this.knowledge) { this.wanted = !this.motion.matches; this.select(this.motion.matches ? 3 : 0, false); return; }
    this.corrected = false;
    this.confirmed = false;
    this.draftRuns = 0;
    this.checkRuns = 0;
    this.revision = 0;
    this.checkedRevision = -1;
    this.wanted = !this.motion.matches;
    this.select(this.motion.matches ? 2 : 0, false);
  }

  steps() {
    return this.dental ? [
      ['files', 'Входные данные', 'Input', 'Заявка клиники', 'Clinic request', 'Свободный текст', 'Free-form text'],
      ['report', 'Агент 1', 'Agent 1', 'Черновик наряда', 'Draft work order', 'Разбор и заполнение полей', 'Extract and fill fields'],
      ['search', 'Агент 2', 'Agent 2', 'Проверка требований', 'Requirements check', 'Пропуски и противоречия', 'Gaps and contradictions'],
      ['users', 'Администратор', 'Administrator', 'Подтверждение в CRM', 'CRM confirmation', 'Решение за человеком', 'A human makes the decision'],
    ] : [
      ['files', 'Закрытый портал', 'Private portal', 'Работы и файлы', 'Jobs and files', 'Записи по объекту и вложения', 'Site records and attachments'],
      ['report', 'Агент 1', 'Agent 1', 'Черновик отчёта', 'Draft report', 'Сбор материалов по объекту', 'Compile site evidence'],
      ['search', 'Агент 2', 'Agent 2', 'Сверка с источниками', 'Source verification', 'Что нужно для согласования', 'What is needed for approval'],
      ['users', 'Менеджер', 'Manager', 'Отправка заказчику', 'Send to the client', 'Проверяет и отправляет сам', 'Reviews and sends personally'],
    ];
  }

  render() {
    if (this.getAttribute('view') === 'knowledge') {
      renderPreview(this.shadowRoot, [STYLESHEET], `<section class="agents"><header class="agents-header"><h3>${this.text('От задания — к инструкции из базы знаний', 'From a task to a knowledge-based instruction')}</h3></header>${this.knowledgeFlow()}${this.knowledgeExample()}</section>`, this.english);
      this.updateKnowledge();
      return;
    }
    if (this.getAttribute('view') === 'storage') {
      renderPreview(this.shadowRoot, [STYLESHEET], `<section class="agents">${this.storageFlow()}</section>`, this.english);
      this.updateStorage();
      return;
    }
    renderPreview(this.shadowRoot, [STYLESHEET], `<section class="agents" aria-label="${this.text('ИИ-агенты', 'AI agents')}">
      <header class="agents-header"><div><span class="eyebrow">${this.text('ИИ-агенты', 'AI agents')}</span><h3>${this.dental ? this.text('От заявки — к заданию зуботехника', 'From a request to a technician task') : this.text('Задания и отчёты', 'Tasks and reports')}</h3></div><span class="stack">Ollama + Qwen3 + Open WebUI</span></header>
      <ol class="agent-flow">${this.steps().map(([glyph,ru,en,titleRu,titleEn,copyRu,copyEn],index) => `<li><button type="button" class="agent-node" data-stage="${index}" aria-pressed="false"><span class="node-icon">${icon(glyph)}</span><span class="node-copy"><small>${this.text(ru,en)}</small><strong>${this.text(titleRu,titleEn)}</strong><span>${this.text(copyRu,copyEn)}</span></span></button>${index < 3 ? `<span class="wire" aria-hidden="true"><i></i>${icon('right')}</span>` : ''}</li>`).join('')}</ol>
      <div class="return-path"><span>${icon('left')}${this.dental ? this.text('Уточнения клиники → повторная проверка', 'Clinic clarifications → check again') : this.text('Исполнитель дополняет данные → повторная проверка', 'Technician adds evidence → check again')}</span><small>${this.text('Без повторной сборки черновика', 'No draft regeneration')}</small></div>
      <section class="workbench" aria-label="${this.text('Пример обработки', 'Processing example')}">
        <header class="bench-header"><strong>${this.dental ? this.text('Наряд DL-1052', 'Work order DL-1052') : this.text('Объект HV-204 · Кафе «Маяк»', 'Site HV-204 · Beacon Cafe')}</strong><span class="sample">${this.text('Демо-данные', 'Sample data')}</span>${this.dental ? `<label>${this.text('Заявка', 'Request')}<select data-scenario aria-label="${this.text('Пример заявки', 'Sample request')}"><option value="missing"${!this.conflict ? ' selected' : ''}>${this.text('Не хватает данных', 'Missing data')}</option><option value="conflict"${this.conflict ? ' selected' : ''}>${this.text('Противоречие', 'Contradiction')}</option></select></label>` : ''}</header>
        <div class="bench-body"><div class="source"><h4>${this.text('Исходные данные', 'Source data')}</h4><div data-source></div></div><div class="draft"><h4>${this.dental ? this.text('Черновик наряда', 'Draft work order') : this.text('Черновик отчёта', 'Draft report')}</h4><div data-draft></div></div><div class="review"><h4>${this.text('Контроль и согласование', 'Review and approval')}</h4><div data-review></div></div></div>
        <footer class="bench-footer"><span data-status role="status" aria-live="polite"></span><div class="controls"><button type="button" class="tool" data-action="restart" title="${this.text('Повторить обработку', 'Restart workflow')}" aria-label="${this.text('Повторить обработку', 'Restart workflow')}">${icon('left')}</button><button type="button" class="tool" data-action="play"></button><button type="button" class="tool" data-action="next" title="${this.text('Следующий этап', 'Next stage')}" aria-label="${this.text('Следующий этап', 'Next stage')}">${icon('right')}</button></div></footer>
      </section>
    </section>`, this.english);
    this.update();
    this.updateStorage();
  }

  knowledgeFlow() {
    const steps = this.dental ? [
      ['files', 'База знаний лаборатории', 'Lab knowledge base', 'Наряд и этап изготовления', 'Work order and production stage'],
      ['search', 'RAG · Open WebUI', 'RAG · Open WebUI', 'Требования и инструкции по этапу', 'Relevant requirements and instructions'],
      ['report', 'Qwen3 · Ollama', 'Qwen3 · Ollama', 'Генерация с контекстом наряда', 'Generate with work order context'],
      ['briefcase', 'Задание зуботехника', 'Technician assignment', 'Комментарий к конкретному этапу', 'A task comment for the technician'],
    ] : [
      ['files', 'База знаний', 'Knowledge base', 'Задание и контекст объекта', 'Task and site context'],
      ['search', 'RAG · Open WebUI', 'RAG · Open WebUI', 'Подбор релевантных фрагментов', 'Retrieve relevant passages'],
      ['report', 'Qwen3 · Ollama', 'Qwen3 · Ollama', 'Генерация по найденным материалам', 'Generate from retrieved context'],
      ['briefcase', 'Задание в CRM', 'CRM assignment', 'Комментарий по конкретному объекту', 'A site-specific task comment'],
    ];
    return `<section class="knowledge" aria-label="${this.text('Комментарии к заданиям по базе знаний', 'Knowledge-based task comments')}"><h4>${this.text('Подготовка заданий · техническая схема RAG', 'Task preparation · RAG technical workflow')}</h4><ol class="knowledge-grid">${steps.map(([glyph,ru,en,copyRu,copyEn],index)=>`<li><${this.knowledge ? `button type="button" data-stage="${index}" aria-pressed="false"` : 'div'} class="knowledge-node"><span class="node-icon">${icon(glyph)}</span><span class="node-copy"><strong>${this.text(ru,en)}</strong><span>${this.text(copyRu,copyEn)}</span></span></${this.knowledge ? 'button' : 'div'}>${index<3?`<span class="knowledge-wire" aria-hidden="true"><i></i>${icon('right')}</span>`:''}</li>`).join('')}</ol></section>`;
  }

  knowledgeExample() {
    if (this.dental) return this.dentalKnowledgeExample();
    return `<section class="rag-example" aria-label="${this.text('Пример поиска в базе знаний', 'Knowledge retrieval example')}"><header class="bench-header"><strong>${this.text('Объект HV-204 · Кафе «Маяк»', 'Site HV-204 · Beacon Cafe')}</strong><span class="sample">${this.text('Локальный пример', 'Local example')}</span></header><div class="rag-cards">
      <article data-rag-card="0"><small>01 · ${this.text('Задание из CRM', 'CRM task')}</small><h4>${this.text('Очистить вытяжку кухни', 'Clean the kitchen exhaust')}</h4><p>${this.text('Ночная смена, 6 часов. Объект работает до 23:00. Нужна инструкция для бригады.', 'Night shift, 6 hours. The site closes at 23:00. The crew needs instructions.')}</p><span class="rag-tag">HV-204 · CRM</span></article>
      <article data-rag-card="1"><small>02 · RAG / Open WebUI</small><h4>${this.text('Поиск по смыслу', 'Semantic search')}</h4><p>${this.text('Запрос: «очистка вытяжки кухни, ночной доступ, фотофиксация». Поиск по инструкциям и карточке объекта.', 'Query: “kitchen exhaust cleaning, night access, photo evidence”. Search instructions and the site record.')}</p><ul><li>${this.text('Регламент вентиляции · § 4.2', 'Ventilation procedure · § 4.2')}</li><li>${this.text('Карточка HV-204 · Доступ', 'HV-204 record · Access')}</li></ul></article>
      <article data-rag-card="2"><small>03 · Qwen3 / Ollama</small><h4>${this.text('Контекст для модели', 'Context for the model')}</h4><blockquote>${this.text('«До начала работ обесточить оборудование. Сделать фото до и после очистки».', '“Isolate power before work. Take photos before and after cleaning.”')}</blockquote><blockquote>${this.text('«Вход через служебный вход после 23:00, доступ согласовать с Мариной».', '“Use the service entrance after 23:00; arrange access with Marina.”')}</blockquote></article>
      <article data-rag-card="3"><small>04 · ${this.text('Комментарий в CRM', 'CRM comment')}</small><h4>${this.text('Инструкция для бригады', 'Crew instructions')}</h4><p>${this.text('После 23:00 согласуйте вход с Мариной. Обесточьте вытяжку перед очисткой. Приложите фото до и после работ.', 'After 23:00, arrange access with Marina. Isolate exhaust power before cleaning. Attach before and after photos.')}</p><span class="rag-tag">${this.text('Источники: регламент § 4.2 + HV-204', 'Sources: procedure § 4.2 + HV-204')}</span><p>${this.text('Менеджер проверяет комментарий перед передачей бригаде.', 'The manager reviews the comment before sharing it with the crew.')}</p></article>
    </div><footer class="bench-footer"><span data-rag-status role="status" aria-live="polite"></span><div class="controls"><button type="button" class="tool" data-action="restart" aria-label="${this.text('Повторить пример', 'Restart example')}">${icon('left')}</button><button type="button" class="tool" data-action="play"></button><button type="button" class="tool" data-action="next" aria-label="${this.text('Следующий шаг', 'Next step')}">${icon('right')}</button></div></footer></section>`;
  }

  dentalKnowledgeExample() {
    const cards = [
      [this.text('Наряд из CRM', 'CRM work order'), this.text('DL-1052 · Коронка на 36', 'DL-1052 · Crown for tooth 36'), this.text('Демо-клиника «Север». Цирконий, цвет A2. Этап: моделирование. Нужно подготовить комментарий зуботехнику.', 'Fictional North Clinic. Zirconia, shade A2. Stage: design. Prepare a technician task comment.')],
      ['RAG / Open WebUI', this.text('Поиск по наряду и этапу', 'Search by order and stage'), this.text('Запрос: «циркониевая коронка, моделирование, требования клиники Север». Найдены: регламент лаборатории § 2.1 и памятка клиники DEMO-N.', 'Query: “zirconia crown, design, North Clinic requirements”. Retrieved: lab procedure § 2.1 and DEMO-N clinic notes.')],
      ['Qwen3 / Ollama', this.text('Фрагменты → контекст модели', 'Passages → model context'), this.text('Регламент § 2.1: «Перед моделированием проверить комплектность сканов и прикус». Памятка DEMO-N: «Приложить скриншот модели к наряду для согласования».', 'Procedure § 2.1: “Check scans and bite record before design.” DEMO-N note: “Attach a model screenshot to the order for approval.”')],
      [this.text('Задание зуботехника', 'Technician assignment'), this.text('Комментарий к моделированию', 'Design task comment'), this.text('DL-1052: проверьте сканы и прикус. После моделирования приложите скриншот к наряду. Источники: регламент § 2.1 и DEMO-N. Администратор проверяет комментарий перед передачей исполнителю.', 'DL-1052: check scans and bite record. After design, attach a screenshot to the order. Sources: procedure § 2.1 and DEMO-N. The administrator reviews the comment before assigning it.')],
    ];
    return `<section class="rag-example" aria-label="${this.text('Пример поиска в базе знаний лаборатории', 'Lab knowledge retrieval example')}"><header class="bench-header"><strong>${this.text('Наряд DL-1052 · Этап: моделирование', 'Work order DL-1052 · Stage: design')}</strong><span class="sample">${this.text('Вымышленный пример', 'Fictional example')}</span></header><div class="rag-cards">${cards.map(([label,title,copy],index)=>`<article data-rag-card="${index}"><small>0${index+1} · ${label}</small><h4>${title}</h4><p>${copy}</p></article>`).join('')}</div><footer class="bench-footer"><span data-rag-status role="status" aria-live="polite"></span><div class="controls"><button type="button" class="tool" data-action="restart" aria-label="${this.text('Повторить пример', 'Restart example')}">${icon('left')}</button><button type="button" class="tool" data-action="play"></button><button type="button" class="tool" data-action="next" aria-label="${this.text('Следующий шаг', 'Next step')}">${icon('right')}</button></div></footer></section>`;
  }

  updateKnowledge() {
    const panel = this.shadowRoot.querySelector('[data-rag-status]');
    if (!panel) return;
    this.shadowRoot.querySelectorAll('[data-stage]').forEach((button,index) => {
      button.setAttribute('aria-pressed', String(index === this.stage));
      button.dataset.state = index === this.stage ? 'active' : index < this.stage ? 'done' : 'pending';
    });
    this.shadowRoot.querySelectorAll('[data-rag-card]').forEach((card,index) => {
      card.dataset.state = index === this.stage ? 'active' : index < this.stage ? 'done' : 'pending';
      card.setAttribute('aria-current', String(index === this.stage));
    });
    panel.textContent = this.text(['Задание передано в поиск', 'Найдены два подходящих источника', 'Фрагменты переданы модели вместе с заданием', this.dental ? 'Комментарий подготовлен для проверки администратором' : 'Комментарий подготовлен для проверки менеджером'][this.stage], ['Task sent to retrieval', 'Two relevant sources found', 'Passages sent to the model with the task', this.dental ? 'Comment ready for administrator review' : 'Comment ready for manager review'][this.stage]);
    this.updateControls();
  }

  storageFlow() {
    if(this.dental) return '';
    const roles = [['worker','Работник','Worker','Назначенные задания и свои объекты','Assigned jobs and own sites'],['manager','Менеджер','Manager','Объекты в своей зоне ответственности','Sites within their responsibility'],['client','Заказчик','Client','Свои объекты и доступные материалы','Own sites and shared materials']];
    return `<section class="storage" aria-label="${this.text('Файловый сервер и доступ к материалам', 'File server and material access')}"><div class="storage-server">${icon('files')}<div><strong>${this.text('Файловый сервер', 'File server')}</strong><span>${this.text('Материалы хранятся по объектам', 'Materials are organized by site')}</span></div><small>${this.text('CRM: роль + привязка к объекту', 'CRM: role + site membership')}</small></div><div class="storage-roles" role="group" aria-label="${this.text('Роли доступа к материалам', 'Material access roles')}">${roles.map(([id,ru,en,copyRu,copyEn])=>`<button type="button" data-storage-role="${id}" aria-pressed="false"><strong>${this.text(ru,en)}</strong><span>${this.text(copyRu,copyEn)}</span></button>`).join('')}</div><div class="storage-data" data-storage-data aria-live="polite"></div></section>`;
  }

  visibleMaterials(role = this.storageRole) {
    const objects = Object.hasOwn(ROLE_OBJECTS,role) ? ROLE_OBJECTS[role] : [];
    return MATERIALS.filter(item=>objects.includes(item.object) && (role!=='client'||item.shared));
  }

  selectStorageRole(role) {
    if(!Object.hasOwn(ROLE_OBJECTS,role)) return;
    this.storageRole = role;
    this.updateStorage();
  }

  updateStorage() {
    const panel = this.shadowRoot.querySelector('[data-storage-data]');
    if(!panel) return;
    this.shadowRoot.querySelectorAll('[data-storage-role]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.storageRole===this.storageRole)));
    panel.innerHTML = `<span class="storage-label">${icon('check')}${this.text('Только доступные этой роли объекты · демо-данные', 'Only sites available to this role · sample data')}</span><ul>${this.visibleMaterials().map(item=>`<li><strong>${item.object}</strong><span>${item.file}</span><small>${this.text(...item.kind)}</small></li>`).join('')}</ul><p>${this.text('Чужие объекты и файлы не отображаются.', 'Other users\' sites and files are not shown.')}</p>`;
  }

  sourceMarkup() {
    if (this.dental) return `<blockquote>${this.text('Клиника «Север»: циркониевая коронка на 36, цвет A2, к 04.12.2026.', 'North Clinic: zirconia crown for 36, shade A2, due 4 Dec 2026.')}${this.conflict ? `<br>${this.text('Случай DEMO-36. Примечание: цвет A3.', 'Case DEMO-36. Note: shade A3.')}` : ''}</blockquote><div class="evidence ${this.corrected ? 'ok' : ''}">${icon(this.corrected ? 'check' : 'files')}${this.corrected ? this.conflict ? this.text('Клиника уточнила: A2', 'Clinic clarified: A2') : this.text('Добавлен случай DEMO-36', 'Case DEMO-36 added') : this.text('Исходная заявка сохранена', 'Original request retained')}</div>`;
    return `<p>${this.text('Очистка вентиляции · 6 ч. Исполнитель отметил завершение работ.', 'Ventilation cleaning · 6 h. The technician marked the job complete.')}</p><ul class="files"><li>${icon('files')}${this.text('до-01.jpg', 'before-01.jpg')}</li><li>${icon('files')}${this.text('акт.pdf', 'job-record.pdf')}</li><li class="${this.corrected ? 'ok' : 'missing'}">${icon(this.corrected ? 'check' : 'alert')}${this.corrected ? this.text('после-01.jpg · добавлено', 'after-01.jpg · added') : this.text('Фото после работ отсутствует', 'After-work photo missing')}</li></ul>`;
  }

  draftMarkup() {
    if (!this.draftRuns || this.stage === 0) return `<p class="empty">${this.text('Ожидает обработки заявки', 'Awaiting input processing')}</p>`;
    const rows = this.dental ? [
      [this.text('Конструкция', 'Restoration'), this.text('Коронка · цирконий', 'Crown · zirconia')], ['FDI', '36'],
      [this.text('Цвет', 'Shade'), this.conflict && !this.corrected ? this.text('A2 / A3 · уточнить', 'A2 / A3 · clarify') : 'A2'],
      [this.text('Случай', 'Case ID'), this.corrected || this.conflict ? 'DEMO-36' : this.text('Не указан', 'Not provided')],
    ] : [
      [this.text('Объект', 'Site'), 'HV-204'], [this.text('Работы', 'Work'), this.text('Очистка вентиляции', 'Ventilation cleaning')],
      [this.text('Трудозатраты', 'Time'), this.text('6 ч', '6 h')], [this.text('Вложения', 'Attachments'), this.corrected ? '3' : '2'],
    ];
    return `<dl>${rows.map(([key,value]) => `<div><dt>${escape(key)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl><small class="draft-note">${this.text('Агент 1: черновик, не финальный документ', 'Agent 1: a draft, not a final document')}</small>`;
  }

  reviewMarkup() {
    if (this.stage < 2) return `<p class="empty">${this.text('Проверка после подготовки черновика', 'Verification follows draft preparation')}</p>`;
    if (this.issue) return `<span class="result warning">${icon('alert')}${this.text('Нужно уточнение', 'Clarification needed')}</span><p>${escape(this.issue)}</p><button type="button" class="action secondary" data-action="resolve">${this.dental ? this.conflict ? this.text('Уточнить цвет: A2', 'Clarify shade: A2') : this.text('Добавить номер случая', 'Add case ID') : this.text('Добавить фото после работ', 'Add after-work photo')}</button>`;
    if (this.stage === 2) return `<span class="result checking">${icon('search')}${this.text('Повторная сверка', 'Checking again')}</span><p>${this.text('Агент 2 сверяет дополненные данные с черновиком.', 'Agent 2 verifies the updated evidence against the draft.')}</p>`;
    if (this.confirmed) return `<span class="result ok">${icon('check')}${this.dental ? this.text('Наряд подтверждён', 'Work order confirmed') : this.text('Отчёт отправлен', 'Report sent')}</span><p>${this.dental ? this.text('Администратор подтвердил наряд в CRM.', 'The administrator confirmed the work order in the CRM.') : this.text('Менеджер проверил черновик и сам отправил отчёт заказчику.', 'The manager reviewed the draft and personally sent the report to the client.')}</p>`;
    return `<span class="result ok">${icon('check')}${this.text('Замечания сняты', 'Checks passed')}</span><p>${this.dental ? this.text('Администратор проверяет поля и подтверждает наряд.', 'The administrator reviews the fields and confirms the work order.') : this.text('Менеджер проверяет отчёт перед отправкой заказчику.', 'The manager reviews the report before sending it to the client.')}</p><button type="button" class="action" data-action="confirm">${this.dental ? this.text('Подтвердить наряд', 'Confirm work order') : this.text('Отправить заказчику', 'Send to the client')}</button>`;
  }

  update() {
    const root = this.shadowRoot;
    if (!root.querySelector('[data-source]')) return;
    root.querySelector('.agents').dataset.stage = String(this.stage);
    root.querySelector('[data-source]').innerHTML = this.sourceMarkup();
    root.querySelector('[data-draft]').innerHTML = this.draftMarkup();
    root.querySelector('[data-review]').innerHTML = this.reviewMarkup();
    root.querySelectorAll('[data-stage]').forEach(button => {
      const index = Number(button.dataset.stage);
      button.setAttribute('aria-pressed', String(index === this.stage));
      button.dataset.state = index === this.stage ? 'active' : index < this.stage ? 'done' : 'pending';
      button.setAttribute('aria-disabled', String(index === 3 && !!this.issue));
    });
    root.querySelector('[data-status]').textContent = this.checkRuns
      ? this.text(`Сборка: ${this.draftRuns} · Проверка: ${this.checkRuns} · Финальное решение — человек`, `Drafts: ${this.draftRuns} · Checks: ${this.checkRuns} · Final decision: human`)
      : this.text('Агенты готовят черновик. Решение принимает человек.', 'Agents prepare a draft. A human makes the decision.');
    this.updateControls();
  }

  updateControls() {
    const play = this.shadowRoot.querySelector('[data-action="play"]');
    if (!play) return;
    const blocked = (!this.knowledge && this.stage === 2 && !!this.issue) || this.stage === 3;
    const label = this.wanted ? this.text('Остановить схему', 'Pause workflow') : this.text('Продолжить схему', 'Play workflow');
    play.innerHTML = icon(this.wanted ? 'pause' : 'play');
    play.setAttribute('aria-label', label);
    play.title = label;
    play.disabled = blocked;
    this.shadowRoot.querySelector('[data-action="next"]').disabled = blocked;
  }

  syncClock() {
    const ready = this.shadowRoot.querySelector('[data-preview-content]');
    const run = !!ready && !ready.hidden && this.wanted && this.getAttribute('view') !== 'storage' && this.visible && !document.hidden && this.isConnected && !(this.stage === 2 && this.issue) && this.stage < 3;
    this.setAttribute('data-running', String(run));
    if (run === this.running) return;
    this.running = run;
    cancelAnimationFrame(this.frame);
    if (run) { this.lastTime = performance.now(); this.frame = requestAnimationFrame(this.tick); }
  }

  tick(now) {
    if (!this.running) return;
    this.elapsed += Math.min(Math.max(0, now - this.lastTime), 100);
    this.lastTime = now;
    if (this.elapsed >= STEP_MS) this.select(this.stage + 1, false);
    if (this.running) this.frame = requestAnimationFrame(this.tick);
  }
}

if (!customElements.get('crm-agent-workflow')) customElements.define('crm-agent-workflow', CrmAgentWorkflow);
