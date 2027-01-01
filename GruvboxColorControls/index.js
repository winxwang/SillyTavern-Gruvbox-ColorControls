const MODULE_NAME = 'gruvbox_color_controls';
const DEFAULTS = Object.freeze({
  mainText: '#d4be98', userText: '#d4be98', botText: '#d4be98', speechText: '#f2e5bc',
  userColor: '#69a54b', userAlpha: 24, botColor: '#69a54b', botAlpha: 24,
  pageColor: '#000000', pageAlpha: 0, chatColor: '#000000', chatAlpha: 0,
  chatButtonBgColor: '#282828', chatButtonBgAlpha: 88, chatButtonTextColor: '#d4be98', chatButtonHoverColor: '#69a54b', chatButtonBorderColor: '#665c54',
  statusContentBgColor: '#282828', statusContentBgAlpha: 82, statusBorderColor: '#665c54',
  statusTextColor: '#d4be98', statusTitleTextColor: '#f2e5bc',
  statusTitleBgColor: '#3c3836', statusTitleBgAlpha: 96,
  backgroundEnabled: false, backgroundAutoSwitch: false, backgroundInterval: 5, backgroundIndex: 0, backgroundImages: [],
  composerAutoHide: false,
});
const PALETTE = [
  ['Gruvbox 米白', '#D4BE98', 'Gruvbox'], ['奶油白', '#F2E5BC', '浅色'], ['纯白', '#FFFFFF', '浅色'], ['浅灰', '#C6C6C6', '浅色'],
  ['草绿', '#69A54B', '绿色'], ['浅草绿', '#A9D18E', '绿色'], ['薄荷绿', '#8ECFA3', '绿色'], ['深绿', '#315C3A', '绿色'],
  ['青色', '#65C3C8', '冷色'], ['天蓝', '#75BDEB', '冷色'], ['蓝色', '#4F86C6', '冷色'], ['深蓝', '#263B5B', '冷色'],
  ['淡紫', '#C7A6E8', '紫粉'], ['紫色', '#9B72CF', '紫粉'], ['粉色', '#E6A1B4', '紫粉'], ['玫红', '#D16D8A', '紫粉'],
  ['橙色', '#E39B54', '暖色'], ['金黄', '#E5C07B', '暖色'], ['砖红', '#CC6666', '暖色'], ['深红', '#7A3030', '暖色'],
  ['深灰', '#3C3836', '中性色'], ['石墨黑', '#282828', '中性色'], ['黑色', '#000000', '中性色'], ['透明底色用黑', '#000000', '中性色'],
];

function normalizeHex(value) {
  let s = String(value ?? '').trim();
  if (!s.startsWith('#')) s = `#${s}`;
  if (/^#[0-9a-f]{3}$/i.test(s)) s = '#' + [...s.slice(1)].map(c => c + c).join('');
  return /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : null;
}
function hexToRgb(hex) {
  const clean = (normalizeHex(hex) || '#000000').slice(1);
  return { r: parseInt(clean.slice(0, 2), 16), g: parseInt(clean.slice(2, 4), 16), b: parseInt(clean.slice(4, 6), 16) };
}
function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Number(v) || 0)).toString(16).padStart(2, '0')).join('');
}
function rgba(color, alpha) {
  const { r, g, b } = hexToRgb(color);
  const a = Math.min(100, Math.max(0, Number(alpha) || 0)) / 100;
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
}
function getSettings() {
  const ctx = SillyTavern.getContext();
  if (!ctx.extensionSettings[MODULE_NAME]) ctx.extensionSettings[MODULE_NAME] = { ...DEFAULTS, backgroundImages: [] };
  const settings = ctx.extensionSettings[MODULE_NAME];
  if (!Array.isArray(settings.backgroundImages) || settings.backgroundImages === DEFAULTS.backgroundImages) settings.backgroundImages = [];
  for (const [key, value] of Object.entries(DEFAULTS)) {
    if (settings[key] === undefined) settings[key] = value;
    if (key.toLowerCase().includes('color') || ['mainText', 'userText', 'botText', 'speechText'].includes(key)) {
      settings[key] = normalizeHex(settings[key]) || value;
    }
  }
  return settings;
}
function applySettings(settings = getSettings()) {
  const root = document.documentElement;
  root.style.setProperty('--gm-main-text', settings.mainText);
  root.style.setProperty('--gm-user-text', settings.userText);
  root.style.setProperty('--gm-bot-text', settings.botText);
  root.style.setProperty('--gm-speech-text', settings.speechText);
  syncSpeechColorToAllIframes(settings.speechText);
  root.style.setProperty('--gm-user-bg', rgba(settings.userColor, settings.userAlpha));
  root.style.setProperty('--gm-bot-bg', rgba(settings.botColor, settings.botAlpha));
  root.style.setProperty('--gm-page-bg', rgba(settings.pageColor, settings.pageAlpha));
  root.style.setProperty('--gm-chat-bg', rgba(settings.chatColor, settings.chatAlpha));
  root.style.setProperty('--gmcc-chat-button-bg', rgba(settings.chatButtonBgColor, settings.chatButtonBgAlpha));
  root.style.setProperty('--gmcc-chat-button-text', settings.chatButtonTextColor);
  root.style.setProperty('--gmcc-chat-button-hover', settings.chatButtonHoverColor);
  root.style.setProperty('--gmcc-chat-button-border', settings.chatButtonBorderColor);
  root.style.setProperty('--gmcc-status-content-bg', rgba(settings.statusContentBgColor, settings.statusContentBgAlpha));
  root.style.setProperty('--gmcc-status-border', settings.statusBorderColor);
  root.style.setProperty('--gmcc-status-text', settings.statusTextColor);
  root.style.setProperty('--gmcc-status-title-text', settings.statusTitleTextColor);
  root.style.setProperty('--gmcc-status-title-bg', rgba(settings.statusTitleBgColor, settings.statusTitleBgAlpha));
  const preview = document.querySelector('#gm-color-controls .gmcc-live-button-preview');
  if (preview) {
    preview.style.setProperty('--gmcc-preview-bg', rgba(settings.chatButtonBgColor, settings.chatButtonBgAlpha));
    preview.style.setProperty('--gmcc-preview-text', settings.chatButtonTextColor);
    preview.style.setProperty('--gmcc-preview-hover', settings.chatButtonHoverColor);
    preview.style.setProperty('--gmcc-preview-border', settings.chatButtonBorderColor);
  }
  document.querySelectorAll('#gm-color-controls .gmcc-live-button-preview').forEach(button => {
    button.style.setProperty('--gmcc-preview-bg', rgba(settings.chatButtonBgColor, settings.chatButtonBgAlpha));
    button.style.setProperty('--gmcc-preview-text', settings.chatButtonTextColor);
    button.style.setProperty('--gmcc-preview-hover', settings.chatButtonHoverColor);
    button.style.setProperty('--gmcc-preview-border', settings.chatButtonBorderColor);
  });
}
function setColor(settings, key, color) {
  const normalized = normalizeHex(color);
  if (!normalized) return false;
  settings[key] = normalized;
  return true;
}
function updateColorControls($root, key, color) {
  const rgb = hexToRgb(color);
  $root.find(`[data-key="${key}"]`).val(color);
  $root.find(`[data-hex-for="${key}"]`).val(color.toUpperCase()).removeClass('gmcc-invalid');
  $root.find(`[data-rgb-for="${key}"] [data-channel="r"]`).val(rgb.r);
  $root.find(`[data-rgb-for="${key}"] [data-channel="g"]`).val(rgb.g);
  $root.find(`[data-rgb-for="${key}"] [data-channel="b"]`).val(rgb.b);
  $root.find(`[data-color-control="${key}"]`).css('--gmcc-current-color', color);
}
function renderPalette($root, key, containerSelector) {
  const $container = $root.find(containerSelector);
  if (!$container.length) return;
  $container.empty();
  if (key === null) {
    const $tools = $('<div class="gmcc-palette-tools"><label for="gmcc-palette-category">颜色分类</label><select id="gmcc-palette-category"><option value="全部">全部颜色</option><option>Gruvbox</option><option>浅色</option><option>绿色</option><option>冷色</option><option>紫粉</option><option>暖色</option><option>中性色</option></select></div>');
    $container.append($tools);
  }
  for (const [name, color, category] of PALETTE) {
    const $button = $('<button type="button" class="gmcc-swatch"></button>')
      .attr('title', `${name} ${color}`).attr('aria-label', `${name} ${color}`)
      .attr('data-apply-color', color).attr('data-target-key', key).attr('data-palette-category', category || '全部').css('background-color', color);
    $container.append($button);
  }
}
function syncControls($root, settings) {
  for (const key of Object.keys(DEFAULTS)) {
    if (typeof DEFAULTS[key] === 'string' && key.toLowerCase().includes('color') || ['mainText', 'userText', 'botText', 'speechText'].includes(key)) {
      updateColorControls($root, key, settings[key]);
      renderPalette($root, key, `[data-swatches-for="${key}"]`);
    }
  }
  for (const key of ['userAlpha', 'botAlpha', 'pageAlpha', 'chatAlpha', 'chatButtonBgAlpha', 'statusContentBgAlpha', 'statusTitleBgAlpha']) {
    $root.find(`[data-key="${key}"]`).val(settings[key]);
    $root.find(`[data-output="${key}"]`).text(`${settings[key]}%`);
  }
  $root.find('#gmcc-composer-auto-hide').prop('checked', !!settings.composerAutoHide);
  $root.find('#gmcc-palette-category').val('全部');
  $root.find('#gmcc-global-palette [data-palette-category]').show();
  renderPalette($root, null, '#gmcc-global-palette');
}
// Apply the configured speech color to quoted dialogue in rendered chat messages.
// Covers native <q> tags, raw quoted text (Chinese/English quotes), inline overrides
// from third-party scripts (such as JS-Slash-Runner), sibling containers created when
// JS-Slash-Runner hides .mes_text in streaming-render mode, and same-origin iframes.
const SPEECH_COLOR_VALUE = 'var(--gm-speech-text, #f2e5bc)';
const DIALOGUE_SKIP_SELECTOR = [
  'q', '.gmcc-spoken-dialogue',
  'script', 'style', 'textarea', 'pre', 'code', 'button', 'a', 'input', 'select', 'option', 'svg', '[contenteditable="true"]',
  '.ch_name', '.name_text', '.timestamp', '.mesIDDisplay', '.mes_timer', '.tokenCounterDisplay',
  '.mes_buttons', '.extraMesButtons', '.mes_edit_buttons', '.swipes-counter', '.mes_bias',
  '.mesAvatarWrapper', '.avatar', '.mes_reasoning_header', '.mes_media_wrapper', '.mes_file_wrapper'
].join(', ');
const SPEECH_QUOTE_PATTERN = /“[^”\n]+”|＂[^＂\n]+＂|"[^"\n]+"|「[^」\n]+」|『[^』\n]+』|‘[^’\n]+’/g;
const observedSpeechIframes = new WeakSet();

function enforceSpeechColorOnElement(el) {
  if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
  if (el.style.getPropertyValue('color') !== SPEECH_COLOR_VALUE || el.style.getPropertyPriority('color') !== 'important') {
    el.style.setProperty('color', SPEECH_COLOR_VALUE, 'important');
  }
}

function colorQuotedSpeechInContainer(container, doc = document) {
  if (!container) return;

  const walker = doc.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent || parent.closest(DIALOGUE_SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);

  for (const node of nodes) {
    const value = node.nodeValue;
    SPEECH_QUOTE_PATTERN.lastIndex = 0;
    if (!SPEECH_QUOTE_PATTERN.test(value)) continue;
    SPEECH_QUOTE_PATTERN.lastIndex = 0;

    const fragment = doc.createDocumentFragment();
    let last = 0;
    for (const match of value.matchAll(SPEECH_QUOTE_PATTERN)) {
      if (match.index > last) fragment.append(doc.createTextNode(value.slice(last, match.index)));
      const span = doc.createElement('span');
      span.className = 'gmcc-spoken-dialogue';
      span.textContent = match[0];
      enforceSpeechColorOnElement(span);
      fragment.append(span);
      last = match.index + match[0].length;
    }
    if (last < value.length) fragment.append(doc.createTextNode(value.slice(last)));
    node.replaceWith(fragment);
  }

  container.querySelectorAll('q, q *, .gmcc-spoken-dialogue, .gmcc-spoken-dialogue *').forEach(enforceSpeechColorOnElement);
}

function syncSpeechColorToIframe(iframe, speechColor) {
  if (!iframe) return;
  try {
    const doc = iframe.contentDocument;
    if (!doc || !doc.documentElement) return;
    const color = speechColor || getSettings().speechText;
    doc.documentElement.style.setProperty('--gm-speech-text', color);

    let styleEl = doc.getElementById('gmcc-iframe-speech-style');
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = 'gmcc-iframe-speech-style';
      styleEl.textContent = 'q, q *, .gmcc-spoken-dialogue, .gmcc-spoken-dialogue * { color: var(--gm-speech-text, #f2e5bc) !important; }';
      (doc.head || doc.documentElement).appendChild(styleEl);
    }

    if (doc.body) {
      colorQuotedSpeechInContainer(doc.body, doc);
      if (!doc.__gmccIframeObserver) {
        const obs = new MutationObserver(() => {
          colorQuotedSpeechInContainer(doc.body, doc);
          obs.takeRecords();
        });
        obs.observe(doc.body, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['style', 'class'],
        });
        doc.__gmccIframeObserver = obs;
      }
    }
  } catch (err) {
    // Ignore cross-origin or sandboxed iframes without same-origin access.
  }
}

function syncSpeechColorToAllIframes(speechColor, rootContainer = null) {
  const scope = rootContainer || document.querySelector('#chat');
  if (!scope) return;
  scope.querySelectorAll('iframe').forEach((iframe) => {
    if (!observedSpeechIframes.has(iframe)) {
      observedSpeechIframes.add(iframe);
      iframe.addEventListener('load', () => syncSpeechColorToIframe(iframe, getSettings().speechText));
    }
    syncSpeechColorToIframe(iframe, speechColor);
  });
}

function colorQuotedSpeech(onlyLastMessage = false) {
  const chat = document.querySelector('#chat');
  if (!chat) return;
  const speechColor = getSettings().speechText;

  if (onlyLastMessage) {
    const lastMes = chat.querySelector('.last_mes') || chat.lastElementChild;
    if (lastMes) {
      colorQuotedSpeechInContainer(lastMes.querySelector('.mes_block') || lastMes, document);
      syncSpeechColorToAllIframes(speechColor, lastMes);
    }
  } else {
    chat.querySelectorAll('.mes').forEach((mes) => {
      colorQuotedSpeechInContainer(mes.querySelector('.mes_block') || mes, document);
    });
    syncSpeechColorToAllIframes(speechColor, chat);
  }

  if (window.__gmccDialogueObserver) {
    window.__gmccDialogueObserver.takeRecords();
  }
}

let dialogueScanRaf = null;
let dialogueScanOnlyLast = false;
let dialogueScanTimer = null;
let dialogueLateTimer = null;
function scheduleColorQuotedSpeech(withTrailingPass = false, onlyLastMessage = false) {
  if (!onlyLastMessage) dialogueScanOnlyLast = false;
  else if (dialogueScanRaf === null) dialogueScanOnlyLast = true;

  if (dialogueScanRaf === null) {
    dialogueScanRaf = window.requestAnimationFrame(() => {
      const scanLastOnly = dialogueScanOnlyLast;
      dialogueScanRaf = null;
      dialogueScanOnlyLast = false;
      colorQuotedSpeech(scanLastOnly);
    });
  }
  if (withTrailingPass) {
    if (dialogueScanTimer !== null) window.clearTimeout(dialogueScanTimer);
    dialogueScanTimer = window.setTimeout(() => {
      dialogueScanTimer = null;
      colorQuotedSpeech(false);
    }, 150);
    if (dialogueLateTimer !== null) window.clearTimeout(dialogueLateTimer);
    dialogueLateTimer = window.setTimeout(() => {
      dialogueLateTimer = null;
      colorQuotedSpeech(false);
    }, 800);
  }
}

function observeChatForDialogue(ctx = null) {
  scheduleColorQuotedSpeech(true);

  // Hook SillyTavern/TauriTavern chat, message render, and streaming lifecycle events so
  // dialogue styling survives chat switches, JS-Slash-Runner streaming render, and virtualization.
  const hostEventSource = ctx?.eventSource || window.eventSource || (typeof eventSource !== 'undefined' ? eventSource : null);
  const hostEventTypes = ctx?.eventTypes || window.event_types || (typeof event_types !== 'undefined' ? event_types : null);
  if (!window.__gmccDialogueEventsHooked && hostEventSource && hostEventTypes) {
    window.__gmccDialogueEventsHooked = true;
    const renderEvents = [
      hostEventTypes.CHAT_CHANGED,
      hostEventTypes.CHARACTER_MESSAGE_RENDERED,
      hostEventTypes.USER_MESSAGE_RENDERED,
      hostEventTypes.MESSAGE_UPDATED,
      hostEventTypes.MESSAGE_EDITED,
      hostEventTypes.MESSAGE_SWIPED,
      hostEventTypes.MORE_MESSAGES_LOADED,
      hostEventTypes.GENERATION_ENDED,
      hostEventTypes.GENERATION_STOPPED,
    ].filter(Boolean);
    for (const evt of renderEvents) {
      hostEventSource.on(evt, () => scheduleColorQuotedSpeech(true, false));
    }
    if (hostEventTypes.STREAM_TOKEN_RECEIVED) {
      hostEventSource.on(hostEventTypes.STREAM_TOKEN_RECEIVED, () => scheduleColorQuotedSpeech(false, true));
    }
  }

  // Install one document-level observer. Observing #chat itself is fragile because
  // TauriTavern or JS-Slash-Runner may replace nodes, hide .mes_text, or add sibling containers.
  if (window.__gmccDialogueObserver) return;

  const root = document.documentElement || document.body;
  if (!root) return;

  window.__gmccDialogueObserver = new MutationObserver((records) => {
    const chat = document.querySelector('#chat');
    if (!chat) return;

    const relevant = records.some((record) => {
      if (record.type === 'attributes') {
        return chat.contains(record.target) && !!record.target.closest?.('.mes_block, .mes');
      }
      if (record.type === 'characterData') return chat.contains(record.target);
      if (record.target === chat || chat.contains(record.target)) return true;
      return Array.from(record.addedNodes || []).some((node) => {
        if (node.nodeType !== Node.ELEMENT_NODE) return false;
        return node.id === 'chat' || node.querySelector?.('#chat') || chat.contains(node);
      });
    });

    if (relevant) scheduleColorQuotedSpeech(true, false);
  });

  window.__gmccDialogueObserver.observe(root, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['style', 'class'],
  });
}
const BACKGROUND_STYLE_PROPS = ['backgroundImage', 'backgroundSize', 'backgroundPosition', 'backgroundRepeat', 'backgroundAttachment'];
let backgroundOriginalStyles = new WeakMap();
let backgroundTimer = null;
function backgroundTarget() {
  return document.querySelector('#bg1') || document.body;
}
function rememberBackgroundStyle(target) {
  if (!target || backgroundOriginalStyles.has(target)) return;
  const snapshot = {};
  for (const prop of BACKGROUND_STYLE_PROPS) snapshot[prop] = target.style[prop];
  backgroundOriginalStyles.set(target, snapshot);
}
function restoreBackgroundStyle(target) {
  if (!target) return;
  const snapshot = backgroundOriginalStyles.get(target);
  if (!snapshot) return;
  for (const prop of BACKGROUND_STYLE_PROPS) target.style[prop] = snapshot[prop] || '';
}
function applyBackgroundImage(settings) {
  const target = backgroundTarget();
  if (!target) return;
  rememberBackgroundStyle(target);
  if (!settings.backgroundEnabled || !settings.backgroundImages.length) {
    restoreBackgroundStyle(target);
    return;
  }
  const maxIndex = settings.backgroundImages.length - 1;
  settings.backgroundIndex = Math.max(0, Math.min(maxIndex, Number(settings.backgroundIndex) || 0));
  const item = settings.backgroundImages[settings.backgroundIndex];
  if (!item?.dataUrl) return;
  target.style.backgroundImage = `url("${item.dataUrl}")`;
  target.style.backgroundSize = 'cover';
  target.style.backgroundPosition = 'center center';
  target.style.backgroundRepeat = 'no-repeat';
  target.style.backgroundAttachment = 'fixed';
}
function stopBackgroundTimer() {
  if (backgroundTimer !== null) window.clearInterval(backgroundTimer);
  backgroundTimer = null;
}
function configureBackgroundTimer(settings, $root, ctx) {
  stopBackgroundTimer();
  if (!settings.backgroundEnabled || !settings.backgroundAutoSwitch || settings.backgroundImages.length < 2) return;
  const minutes = Math.max(1, Math.min(1440, Number(settings.backgroundInterval) || 5));
  backgroundTimer = window.setInterval(() => {
    settings.backgroundIndex = (settings.backgroundIndex + 1) % settings.backgroundImages.length;
    applyBackgroundImage(settings);
    updateBackgroundStatus($root, settings);
    ctx.saveSettingsDebounced();
  }, minutes * 60 * 1000);
}
function updateBackgroundStatus($root, settings) {
  const total = settings.backgroundImages.length;
  const current = total ? Math.min(total, Math.max(1, settings.backgroundIndex + 1)) : 0;
  $root.find('#gmcc-bg-status').text(total ? `已添加 ${total} 张图片；当前第 ${current} 张：${settings.backgroundImages[settings.backgroundIndex]?.name || '背景图片'}` : '尚未选择背景图片');
  $root.find('#gmcc-bg-auto').prop('checked', !!settings.backgroundAutoSwitch).prop('disabled', !settings.backgroundEnabled || total < 2);
  $root.find('#gmcc-bg-interval').val(settings.backgroundInterval || 5).prop('disabled', !settings.backgroundEnabled || !settings.backgroundAutoSwitch);
  $root.find('#gmcc-bg-feature-toggle').text(settings.backgroundEnabled ? '关闭背景图片功能' : '开启背景图片功能').toggleClass('gmcc-bg-enabled', !!settings.backgroundEnabled);
  $root.find('#gmcc-bg-prev, #gmcc-bg-next').prop('disabled', !total);
  $root.find('#gmcc-bg-clear').prop('disabled', !total);
  const $list = $root.find('#gmcc-bg-list').empty();
  settings.backgroundImages.forEach((item, index) => {
    const $item = $('<div class="gmcc-bg-thumb"></div>');
    const $img = $('<img alt="背景预览">').attr('src', item.dataUrl).attr('title', item.name || `背景 ${index + 1}`);
    const $name = $('<button type="button" class="menu_button gmcc-bg-select"></button>').text(`${index + 1}. ${item.name || '背景图片'}`).attr('data-bg-index', index).toggleClass('gmcc-bg-current', index === settings.backgroundIndex);
    const $remove = $('<button type="button" class="menu_button gmcc-bg-remove" aria-label="移除图片">移除</button>').attr('data-bg-remove', index);
    $item.append($img, $name, $remove);
    $list.append($item);
  });
}
function imageFileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error(`${file.name} 不是图片文件`));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`读取失败：${file.name}`));
    reader.onload = () => {
      const source = new Image();
      source.onerror = () => reject(new Error(`无法解析图片：${file.name}`));
      source.onload = () => {
        const maxSide = 1920;
        const scale = Math.min(1, maxSide / Math.max(source.naturalWidth, source.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
        const context = canvas.getContext('2d');
        context.drawImage(source, 0, 0, canvas.width, canvas.height);
        // JPEG 压缩显著降低扩展设置体积；透明图片会在此转换为白底 JPEG。
        resolve({ name: file.name, dataUrl: canvas.toDataURL('image/jpeg', 0.82) });
      };
      source.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Automatically collapse the SillyTavern composer after a message is sent.
// The real composer DOM is left intact; the compact bar only proxies its send button.
function setComposerCollapsed(collapsed) {
  const form = document.querySelector('#send_form');
  if (!form) return;
  const bar = form.querySelector('#gmcc-composer-collapsed-bar');
  const enabled = !!getSettings().composerAutoHide;
  const shouldCollapse = !!collapsed && enabled;
  form.classList.toggle('gmcc-composer-collapsed', shouldCollapse);
  if (bar) {
    bar.hidden = !shouldCollapse;
    const expand = bar.querySelector('#gmcc-composer-expand');
    if (expand) expand.setAttribute('aria-expanded', String(!shouldCollapse));
  }
  if (!shouldCollapse && collapsed === false) {
    const textarea = document.querySelector('#send_textarea');
    if (textarea) textarea.focus({ preventScroll: true });
  }
}

function ensureComposerCollapseBar() {
  const form = document.querySelector('#send_form');
  if (!form) return null;
  let bar = form.querySelector('#gmcc-composer-collapsed-bar');
  if (bar) return bar;
  bar = document.createElement('div');
  bar.id = 'gmcc-composer-collapsed-bar';
  bar.className = 'gmcc-composer-collapsed-bar';
  bar.hidden = true;
  bar.innerHTML = `
    <button type="button" id="gmcc-composer-proxy-send" class="menu_button gmcc-composer-icon-button" title="发送 / 继续" aria-label="发送 / 继续"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i></button>
    <button type="button" id="gmcc-composer-expand" class="menu_button gmcc-composer-icon-button" title="展开输入框" aria-label="展开输入框" aria-expanded="false"><i class="fa-solid fa-expand-alt" aria-hidden="true"></i></button>
  `;
  form.appendChild(bar);
  return bar;
}

function setupComposerAutoHide(settings) {
  window.__gmccComposerSettings = settings;
  const setup = () => {
    const form = document.querySelector('#send_form');
    if (!form) return false;
    ensureComposerCollapseBar();
    if (!document.documentElement.dataset.gmccComposerDelegates) {
      document.documentElement.dataset.gmccComposerDelegates = '1';
      document.addEventListener('click', (event) => {
        const target = event.target instanceof Element ? event.target : event.target?.parentElement;
        if (!target) return;
        if (target.closest('#gmcc-composer-expand')) {
          setComposerCollapsed(false);
          return;
        }
        if (target.closest('#gmcc-composer-proxy-send')) {
          document.querySelector('#send_but')?.click();
          return;
        }
        if (target.closest('#send_but')) {
          window.setTimeout(() => {
            const current = window.__gmccComposerSettings;
            const textarea = document.querySelector('#send_textarea');
            if (current?.composerAutoHide && textarea && !textarea.value.trim()) setComposerCollapsed(true);
          }, 450);
        }
      }, true);
      document.addEventListener('keydown', (event) => {
        if (event.target?.id !== 'send_textarea' || event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
        window.setTimeout(() => {
          const current = window.__gmccComposerSettings;
          const textarea = document.querySelector('#send_textarea');
          if (current?.composerAutoHide && textarea && !textarea.value.trim()) setComposerCollapsed(true);
        }, 500);
      }, true);
    }
    return true;
  };
  // SillyTavern may rebuild the composer; ensure the compact bar exists when available.
  if (!setup() && !window.__gmccComposerObserver) {
    window.__gmccComposerObserver = new MutationObserver(() => {
      if (setup()) window.__gmccComposerObserver.disconnect();
    });
    window.__gmccComposerObserver.observe(document.body, { childList: true, subtree: true });
  }
  // Prefer the host's message-sent event, with click/Enter fallbacks above.
  const hostEventSource = window.eventSource || (typeof eventSource !== 'undefined' ? eventSource : null);
  const hostEventTypes = window.event_types || (typeof event_types !== 'undefined' ? event_types : null);
  if (!window.__gmccComposerEventHooked && hostEventSource && hostEventTypes?.MESSAGE_SENT) {
    window.__gmccComposerEventHooked = true;
    hostEventSource.on(hostEventTypes.MESSAGE_SENT, () => {
      if (window.__gmccComposerSettings?.composerAutoHide) setComposerCollapsed(true);
    });
  }
  if (!settings.composerAutoHide) setComposerCollapsed(false);
}

async function init() {
  if (!window.SillyTavern?.getContext || !window.jQuery) return;
  const ctx = SillyTavern.getContext();
  const settings = getSettings();
  applySettings(settings);
  observeChatForDialogue(ctx);
  let markup;
  const templateCandidates = ['third-party/SillyTavern-Gruvbox-ColorControls', 'third-party/GruvboxColorControls'];
  let lastTemplateErr = null;
  for (const templatePath of templateCandidates) {
    try {
      markup = await ctx.renderExtensionTemplateAsync(templatePath, 'settings');
      if (markup) break;
    } catch (err) {
      lastTemplateErr = err;
    }
  }
  if (!markup) {
    console.error('[GruvboxColorControls] Could not render settings panel:', lastTemplateErr);
    return;
  }
  if (!document.querySelector('#gm-color-controls')) $('#extensions_settings2').append(markup);
  const $root = $('#gm-color-controls');
  syncControls($root, settings);
  if (!Array.isArray(settings.backgroundImages)) settings.backgroundImages = [];
  if (settings.backgroundInterval === undefined) settings.backgroundInterval = 5;
  applyBackgroundImage(settings);
  updateBackgroundStatus($root, settings);
  configureBackgroundTimer(settings, $root, ctx);
  setupComposerAutoHide(settings);
  let activeColorKey = 'speechText';
  $root.off('.gmcc');

  $root.on('focusin.gmcc click.gmcc', '[data-key], [data-hex-for], [data-rgb-key]', function () {
    activeColorKey = this.dataset.key || this.dataset.hexFor || this.dataset.rgbKey || activeColorKey;
  });
  $root.on('input.gmcc change.gmcc', 'input[data-key]', function () {
    const key = this.dataset.key;
    if (this.type === 'color') {
      setColor(settings, key, this.value);
      updateColorControls($root, key, settings[key]);
    } else if (this.type === 'range') {
      settings[key] = Math.max(0, Math.min(100, Number(this.value) || 0));
      $root.find(`[data-output="${key}"]`).text(`${settings[key]}%`);
    }
    applySettings(settings);
    ctx.saveSettingsDebounced();
  });
  $root.on('input.gmcc', 'input[data-hex-for]', function () {
    const key = this.dataset.hexFor;
    const normalized = normalizeHex(this.value);
    if (!normalized) { $(this).addClass('gmcc-invalid'); return; }
    setColor(settings, key, normalized);
    updateColorControls($root, key, normalized);
    activeColorKey = key;
    applySettings(settings);
    ctx.saveSettingsDebounced();
  });
  $root.on('blur.gmcc change.gmcc', 'input[data-hex-for]', function () {
    const key = this.dataset.hexFor;
    if (!normalizeHex(this.value)) updateColorControls($root, key, settings[key]);
  });
  $root.on('input.gmcc change.gmcc', 'input[data-rgb-key]', function () {
    const key = this.dataset.rgbKey;
    const $group = $root.find(`[data-rgb-for="${key}"]`);
    const channelValues = {};
    $group.find('[data-rgb-key]').each(function () {
      const v = Number(this.value);
      channelValues[this.dataset.channel] = Math.max(0, Math.min(255, Number.isFinite(v) ? v : 0));
    });
    const color = rgbToHex(channelValues.r, channelValues.g, channelValues.b);
    setColor(settings, key, color);
    updateColorControls($root, key, color);
    activeColorKey = key;
    applySettings(settings);
    ctx.saveSettingsDebounced();
  });
  $root.on('change.gmcc', '#gmcc-palette-category', function () {
    const category = this.value;
    $root.find('#gmcc-global-palette [data-palette-category]').each(function () {
      $(this).toggle(category === '全部' || this.dataset.paletteCategory === category);
    });
  });
  $root.on('click.gmcc', '[data-apply-color]', function () {
    const key = this.dataset.targetKey || activeColorKey;
    const color = this.dataset.applyColor;
    if (!setColor(settings, key, color)) return;
    activeColorKey = key;
    updateColorControls($root, key, settings[key]);
    applySettings(settings);
    ctx.saveSettingsDebounced();
  });
  $root.on('click.gmcc', '[data-copy-key]', async function () {
    const key = this.dataset.copyKey;
    try {
      await navigator.clipboard.writeText(settings[key].toUpperCase());
      if (window.toastr) toastr.success(`已复制 ${settings[key].toUpperCase()}`);
    } catch (err) {
      const $input = $root.find(`[data-hex-for="${key}"]`).trigger('focus').trigger('select');
      if (window.toastr) toastr.info('浏览器未允许自动复制，请手动复制已选中的色值');
    }
  });
  $root.on('change.gmcc', '#gmcc-composer-auto-hide', function () {
    settings.composerAutoHide = this.checked;
    window.__gmccComposerSettings = settings;
    if (!settings.composerAutoHide) setComposerCollapsed(false);
    setupComposerAutoHide(settings);
    ctx.saveSettingsDebounced();
  });
  $root.on('click.gmcc', '#gmcc-reset', function () {
    Object.assign(settings, { ...DEFAULTS, backgroundImages: [] });
    setupComposerAutoHide(settings);
    syncControls($root, settings);
    applySettings(settings);
    applyBackgroundImage(settings);
    configureBackgroundTimer(settings, $root, ctx);
    updateBackgroundStatus($root, settings);
    ctx.saveSettingsDebounced();
    if (window.toastr) toastr.success('已恢复 Gruvbox 调色默认值');
  });
  $root.on('click.gmcc', '#gmcc-bg-feature-toggle', function () {
    settings.backgroundEnabled = !settings.backgroundEnabled;
    applyBackgroundImage(settings);
    configureBackgroundTimer(settings, $root, ctx);
    updateBackgroundStatus($root, settings);
    ctx.saveSettingsDebounced();
  });
  $root.on('change.gmcc', '#gmcc-bg-files', async function () {
    const files = Array.from(this.files || []);
    if (!files.length) return;
    const $input = $(this);
    $root.find('#gmcc-bg-import-status').text(`正在处理 ${files.length} 张图片…`);
    const imported = [];
    for (const file of files) {
      try { imported.push(await imageFileToDataUrl(file)); }
      catch (err) { console.warn('[GruvboxColorControls] Background image import failed:', err); }
    }
    if (imported.length) {
      settings.backgroundImages.push(...imported);
      if (settings.backgroundImages.length > 30) settings.backgroundImages = settings.backgroundImages.slice(-30);
      settings.backgroundIndex = settings.backgroundImages.length - imported.length;
      // 导入图片后自动开启背景功能，用户也可随时通过开关关闭。
      settings.backgroundEnabled = true;
      applyBackgroundImage(settings);
      configureBackgroundTimer(settings, $root, ctx);
      updateBackgroundStatus($root, settings);
      ctx.saveSettingsDebounced();
      $root.find('#gmcc-bg-import-status').text(`成功添加 ${imported.length} 张图片。图片已压缩后保存到扩展设置。`);
    } else {
      $root.find('#gmcc-bg-import-status').text('没有成功导入图片，请选择 JPG、PNG、WEBP 等图片文件。');
    }
    $input.val('');
  });
  $root.on('change.gmcc', '#gmcc-bg-auto', function () {
    settings.backgroundAutoSwitch = this.checked;
    configureBackgroundTimer(settings, $root, ctx);
    updateBackgroundStatus($root, settings);
    ctx.saveSettingsDebounced();
  });
  $root.on('change.gmcc', '#gmcc-bg-interval', function () {
    settings.backgroundInterval = Math.max(1, Math.min(1440, Number(this.value) || 5));
    configureBackgroundTimer(settings, $root, ctx);
    updateBackgroundStatus($root, settings);
    ctx.saveSettingsDebounced();
  });
  $root.on('click.gmcc', '#gmcc-bg-prev, #gmcc-bg-next', function () {
    const total = settings.backgroundImages.length;
    if (!total) return;
    settings.backgroundIndex = this.id === 'gmcc-bg-prev'
      ? (settings.backgroundIndex - 1 + total) % total
      : (settings.backgroundIndex + 1) % total;
    applyBackgroundImage(settings);
    updateBackgroundStatus($root, settings);
    ctx.saveSettingsDebounced();
  });
  $root.on('click.gmcc', '.gmcc-bg-select', function () {
    settings.backgroundIndex = Number(this.dataset.bgIndex) || 0;
    applyBackgroundImage(settings);
    updateBackgroundStatus($root, settings);
    ctx.saveSettingsDebounced();
  });
  $root.on('click.gmcc', '.gmcc-bg-remove', function () {
    const index = Number(this.dataset.bgRemove);
    if (!Number.isInteger(index) || index < 0 || index >= settings.backgroundImages.length) return;
    settings.backgroundImages.splice(index, 1);
    if (settings.backgroundIndex >= settings.backgroundImages.length) settings.backgroundIndex = Math.max(0, settings.backgroundImages.length - 1);
    applyBackgroundImage(settings);
    configureBackgroundTimer(settings, $root, ctx);
    updateBackgroundStatus($root, settings);
    ctx.saveSettingsDebounced();
  });
  $root.on('click.gmcc', '#gmcc-bg-clear', function () {
    settings.backgroundImages = [];
    settings.backgroundIndex = 0;
    settings.backgroundAutoSwitch = false;
    applyBackgroundImage(settings);
    configureBackgroundTimer(settings, $root, ctx);
    updateBackgroundStatus($root, settings);
    ctx.saveSettingsDebounced();
  });
  observeChatForDialogue(ctx);
  console.log('[GruvboxColorControls] v1.6.3 JS-Slash-Runner streaming render compatibility ready');
}
if (window.jQuery) jQuery(init);
