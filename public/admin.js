// Back office: builds an edit form from SCHEMA, loads the content from
// /api/content and saves it back with PUT.

// Each section maps to a key in data/content.json.
// fields: [key, label, type]  type is 'text' (default), 'textarea' or 'color'.
// list:   a repeatable group (features, FAQ, ...) with its own fields.
const SCHEMA = [
  {
    key: 'site', title: 'Page & Google search',
    fields: [
      ['name', 'Brand name'],
      ['title', 'Page title (browser tab and Google result)'],
      ['description', 'Description (Google result snippet)', 'textarea'],
      ['url', 'Website URL'],
    ],
  },
  {
    key: 'hero', title: 'Top of page',
    fields: [['eyebrow', 'Small label'], ['headline', 'Headline'], ['lead', 'Intro text', 'textarea'], ['cta', 'Button text']],
  },
  {
    key: 'features', title: 'Features',
    fields: [['heading', 'Section heading']],
    list: { key: 'items', label: 'Feature', fields: [['icon', 'Icon (1–2 characters)'], ['title', 'Title'], ['text', 'Text', 'textarea']] },
  },
  {
    key: 'demo', title: 'Demo',
    fields: [['heading', 'Section heading'], ['intro', 'Intro text']],
    list: { key: 'items', label: 'Scenario', fields: [['button', 'Button text'], ['says', 'What the user says'], ['answer', 'What appears in the lens (one line per row)', 'textarea']] },
  },
  {
    key: 'specs', title: 'Specs',
    fields: [['heading', 'Section heading']],
    list: { key: 'items', label: 'Spec', fields: [['label', 'Name'], ['value', 'Value']] },
  },
  {
    key: 'preorder', title: 'Pre-order',
    fields: [['heading', 'Section heading'], ['price', 'Price (number only)'], ['currency', 'Currency (e.g. USD, THB)'], ['button', 'Button text']],
    list: { key: 'colours', label: 'Frame colour', fields: [['name', 'Colour name'], ['hex', 'Colour', 'color']] },
  },
  {
    key: 'faq', title: 'FAQ',
    fields: [['heading', 'Section heading']],
    list: { key: 'items', label: 'Question', fields: [['q', 'Question'], ['a', 'Answer', 'textarea']] },
  },
  {
    key: 'facebook', title: 'Facebook share preview',
    note: 'Shown when someone shares the link on Facebook or Messenger. Keep it true to the page.',
    fields: [['title', 'Title'], ['description', 'Description', 'textarea'], ['image', 'Image URL (1200 × 630)']],
  },
  {
    key: 'tracking', title: 'Facebook Pixel',
    note: 'Paste the Pixel ID from Meta Events Manager (digits only). Leave empty to turn the pixel off. Tracks PageView on every visit.',
    fields: [['metaPixelId', 'Meta Pixel ID']],
  },
  { key: 'footer', title: 'Footer', fields: [['text', 'Footer text']] },
];

const form = document.getElementById('form');
const saveBtn = document.getElementById('save');
const statusEl = document.getElementById('status');
const preview = document.getElementById('preview');
let data = null;
let dirty = false;

function setStatus(text, kind = '') {
  statusEl.textContent = text;
  statusEl.className = `status ${kind}`;
}

function markDirty() {
  dirty = true;
  saveBtn.disabled = false;
  setStatus('Unsaved changes');
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => (k === 'class' ? (node.className = v) : node.setAttribute(k, v)));
  children.forEach((c) => node.append(c));
  return node;
}

// One input bound to obj[key]: typing updates the data object directly.
function field(obj, [key, label, type = 'text']) {
  const id = `f${Math.random().toString(36).slice(2)}`;
  const input = type === 'textarea' ? el('textarea', { id, rows: 3 }) : el('input', { id, type });
  input.value = obj[key] ?? '';
  input.addEventListener('input', () => {
    obj[key] = input.value;
    markDirty();
  });
  return el('div', { class: 'field' }, el('label', { for: id }, label), input);
}

function emptyItem(fields) {
  return Object.fromEntries(fields.map(([k, , type]) => [k, type === 'color' ? '#1f2330' : '']));
}

function renderList(section, container) {
  const { key, label, fields } = section.list;
  const items = data[section.key][key];
  container.replaceChildren();

  items.forEach((item, i) => {
    const tools = el('div', { class: 'item-tools' });
    const btn = (text, title, onClick, disabled = false) => {
      const b = el('button', { type: 'button', class: 'mini', title }, text);
      b.disabled = disabled;
      b.addEventListener('click', () => {
        onClick();
        markDirty();
        renderList(section, container);
      });
      tools.append(b);
    };
    btn('↑', 'Move up', () => items.splice(i - 1, 0, items.splice(i, 1)[0]), i === 0);
    btn('↓', 'Move down', () => items.splice(i + 1, 0, items.splice(i, 1)[0]), i === items.length - 1);
    btn('Remove', 'Remove', () => items.splice(i, 1));

    const card = el('div', { class: 'item' }, el('div', { class: 'item-head' }, el('strong', {}, `${label} ${i + 1}`), tools));
    fields.forEach((f) => card.append(field(item, f)));
    container.append(card);
  });

  const add = el('button', { type: 'button', class: 'add' }, `+ Add ${label.toLowerCase()}`);
  add.addEventListener('click', () => {
    items.push(emptyItem(fields));
    markDirty();
    renderList(section, container);
  });
  container.append(add);
}

function renderForm() {
  form.replaceChildren();
  SCHEMA.forEach((section) => {
    data[section.key] ??= {};
    const box = el('details', { class: 'section', open: '' }, el('summary', {}, section.title));
    if (section.note) box.append(el('p', { class: 'hint' }, section.note));
    section.fields.forEach((f) => box.append(field(data[section.key], f)));
    if (section.list) {
      data[section.key][section.list.key] ??= [];
      const listBox = el('div', { class: 'list' });
      box.append(listBox);
      renderList(section, listBox);
    }
    form.append(box);
  });
}

async function load() {
  const res = await fetch('/api/content', { cache: 'no-store' });
  if (!res.ok) throw new Error(`Could not load content (${res.status})`);
  data = await res.json();
  renderForm();
}

async function save() {
  saveBtn.disabled = true;
  setStatus('Saving…');
  try {
    const res = await fetch('/api/content', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || res.status);
    data = await res.json();
    dirty = false;
    renderForm();
    setStatus('Saved ✓', 'ok');
    preview.src = preview.src; // reload preview
  } catch (err) {
    saveBtn.disabled = false;
    setStatus(`Save failed: ${err.message}`, 'error');
  }
}

saveBtn.addEventListener('click', save);
form.addEventListener('submit', (e) => e.preventDefault());

// Ctrl/Cmd + S saves.
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 's') {
    e.preventDefault();
    if (dirty) save();
  }
});

// Warn before leaving with unsaved changes.
window.addEventListener('beforeunload', (e) => {
  if (dirty) e.preventDefault();
});

// Preview tabs: show the page each visitor type gets.
document.querySelectorAll('.tabs button').forEach((btn, _, all) => {
  btn.addEventListener('click', () => {
    all.forEach((b) => b.classList.toggle('active', b === btn));
    preview.src = `/?as=${btn.dataset.as}`;
  });
});

load().catch((err) => setStatus(err.message, 'error'));
