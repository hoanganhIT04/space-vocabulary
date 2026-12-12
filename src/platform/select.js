import { icon } from './ui.js';

const controls = new WeakMap();
let opened;
let sequence = 0;

document.addEventListener('pointerdown', event => {
  if (opened && !opened.wrapper.contains(event.target)) opened.close();
});

// Keep native selects as the data/form source; only replace their visual control.
export function enhanceSelects(root) {
  root.querySelectorAll('select').forEach(select => {
    if (controls.has(select)) { controls.get(select).refresh(); return; }
    const wrapper = document.createElement('div');
    wrapper.className = 'orbit-select';
    select.before(wrapper); wrapper.append(select);
    select.classList.add('orbit-native-select');
    select.tabIndex = -1; select.setAttribute('aria-hidden', 'true');

    const button = document.createElement('button');
    button.type = 'button'; button.className = 'orbit-select-trigger';
    button.id = `orbit-select-${++sequence}`;
    button.setAttribute('role', 'combobox');
    button.setAttribute('aria-haspopup', 'listbox');
    button.setAttribute('aria-expanded', 'false');
    const label = select.closest('label') || (select.id && root.querySelector(`label[for="${select.id}"]`));
    const labelText = label?.querySelector('span')?.textContent || label?.textContent || select.getAttribute('aria-label') || 'Chọn tùy chọn';
    if (label) label.htmlFor = button.id;
    const menu = document.createElement('div');
    menu.className = 'orbit-select-menu'; menu.id = `${button.id}-options`; menu.hidden = true;
    menu.setAttribute('role', 'listbox'); menu.setAttribute('aria-label', labelText.trim());
    button.setAttribute('aria-controls', menu.id);
    wrapper.append(button, menu);
    let active = -1, search = '', typedAt = 0;
    const options = () => [...select.options];
    function close() {
      wrapper.classList.remove('is-open', 'opens-up'); menu.hidden = true;
      button.setAttribute('aria-expanded', 'false'); button.removeAttribute('aria-activedescendant');
      if (opened === api) opened = null;
    }
    function refresh() {
      const selected = select.selectedOptions[0];
      button.replaceChildren();
      const text = document.createElement('span'); text.textContent = selected?.textContent || 'Chọn tùy chọn';
      button.append(text); button.insertAdjacentHTML('beforeend', icon('down'));
      button.disabled = select.disabled || options().length === 0;
      button.setAttribute('aria-label', `${labelText.trim()}: ${text.textContent}`);
      menu.replaceChildren();
      options().forEach((option, index) => {
        const item = document.createElement('div');
        item.id = `${menu.id}-${index}`; item.className = 'orbit-select-option';
        item.setAttribute('role', 'option'); item.setAttribute('aria-selected', String(option.selected));
        item.setAttribute('aria-disabled', String(option.disabled));
        const title = document.createElement('span'); title.textContent = option.textContent;
        item.append(title); if (option.selected) item.insertAdjacentHTML('beforeend', icon('check'));
        item.onpointerdown = event => event.preventDefault();
        item.onclick = event => { event.preventDefault(); event.stopPropagation(); if (!option.disabled) choose(index); };
        menu.append(item);
      });
      if (!menu.hidden) highlight(active);
    }
    function highlight(index) {
      active = index;
      [...menu.children].forEach((item, i) => item.classList.toggle('is-highlighted', i === index));
      if (menu.children[index]) {
        button.setAttribute('aria-activedescendant', menu.children[index].id);
        menu.children[index].scrollIntoView({ block: 'nearest' });
      }
    }
    function open() {
      if (button.disabled) return;
      opened?.close(); refresh();
      const bounds = wrapper.getBoundingClientRect();
      let clipTop = 12, clipBottom = innerHeight - 12;
      for (let parent = wrapper.parentElement; parent; parent = parent.parentElement) {
        if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(parent).overflowY)) {
          const clip = parent.getBoundingClientRect();
          clipTop = Math.max(clipTop, clip.top); clipBottom = Math.min(clipBottom, clip.bottom);
        }
      }
      const below = clipBottom - bounds.bottom;
      const above = bounds.top - clipTop;
      const upward = below < 180 && above > below;
      menu.style.maxHeight = `${Math.max(72, Math.min(260, (upward ? above : below) - 8))}px`;
      wrapper.classList.add('is-open'); wrapper.classList.toggle('opens-up', upward);
      menu.hidden = false; button.setAttribute('aria-expanded', 'true'); opened = api;
      highlight(select.selectedIndex);
    }
    function choose(index) {
      select.selectedIndex = index;
      close(); refresh();
      select.dispatchEvent(new Event('change', { bubbles: true }));
      refreshSelects(root); button.focus();
    }
    button.onclick = event => { event.preventDefault(); event.stopPropagation(); menu.hidden ? open() : close(); };
    button.onkeydown = event => {
      const enabled = options().map((option, index) => !option.disabled ? index : -1).filter(i => i >= 0);
      if (event.key === 'Tab') { close(); return; }
      if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); event.stopPropagation(); close(); return; }
      if (['Enter', ' '].includes(event.key)) {
        event.preventDefault(); if (menu.hidden) open(); else if (enabled.includes(active)) choose(active); return;
      }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault(); if (menu.hidden) open();
        const position = enabled.indexOf(active);
        const next = event.key === 'Home' ? enabled[0] : event.key === 'End' ? enabled.at(-1) : enabled[Math.max(0, Math.min(enabled.length - 1, position + (event.key === 'ArrowDown' ? 1 : -1)))];
        highlight(next); return;
      }
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        search = Date.now() - typedAt < 700 ? search + event.key : event.key; typedAt = Date.now();
        if (menu.hidden) open();
        const match = enabled.find(i => options()[i].textContent.toLocaleLowerCase('vi').startsWith(search.toLocaleLowerCase('vi')));
        if (match !== undefined) highlight(match);
      }
    };
    wrapper.onfocusout = event => { if (!wrapper.contains(event.relatedTarget)) close(); };
    select.addEventListener('change', refresh);
    const api = { wrapper, close, refresh };
    controls.set(select, api); refresh();
  });
}

export function refreshSelects(root) {
  root.querySelectorAll('select').forEach(select => controls.get(select)?.refresh());
}

export function closeSelects() { opened?.close(); }
