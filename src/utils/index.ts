import { UAParser } from 'ua-parser-js';

const osinfo = new UAParser().getOS();

// 对话框宽度
export const defaultDialogWidth = 700;
export const dialogWidth = (clientWidth: number) => {
  return clientWidth < defaultDialogWidth / 0.95 ? clientWidth * 0.95 : defaultDialogWidth;
};

export const detectOS = () => {
  // ua-parser-js v2 的 OS 名称改为 macOS / Chrome OS 等大小写混排的写法，
  // 这里统一转小写再匹配，避免 "Mac" 匹配不到 "macOS"。
  const name = (osinfo.name || '').toLowerCase();

  if (name.includes('win')) {
    return 'Windows';
  } else if (name.includes('mac')) {
    return 'MacOS';
  } else if (name.includes('android')) {
    return 'Android';
  } else if (name.includes('chrome')) {
    return 'ChromeOS';
  } else if (name.includes('linux')) {
    return 'Linux';
  } else if (name.includes('x11')) {
    return 'UNIX';
  }

  return 'Unknown';
};

// 快捷键的主修饰键：Mac 显示 ⌘（Command），其余平台统一用 Ctrl
export const metaKey = () => {
  return detectOS() === 'MacOS' ? '⌘' : 'Ctrl';
};

export const altKey = () => {
  return detectOS() === 'MacOS' ? '⌥' : 'Alt';
};

export const searchShortcut = () => {
  return metaKey() + ' + K';
};

export const newbookShortcut = () => {
  return metaKey() + ' + B';
};

export const intval = (mixedVar, base = 10) => {
  //  discuss at: https://locutus.io/php/intval/
  // original by: Kevin van Zonneveld (https://kvz.io)
  // improved by: stensi
  // bugfixed by: Kevin van Zonneveld (https://kvz.io)
  // bugfixed by: Brett Zamir (https://brett-zamir.me)
  // bugfixed by: Rafał Kukawski (https://blog.kukawski.pl)
  //    input by: Matteo
  //   example 1: intval('Kevin van Zonneveld')
  //   returns 1: 0
  //   example 2: intval(4.2)
  //   returns 2: 4
  //   example 3: intval(42, 8)
  //   returns 3: 42
  //   example 4: intval('09')
  //   returns 4: 9
  //   example 5: intval('1e', 16)
  //   returns 5: 30
  //   example 6: intval(0x200000001)
  //   returns 6: 8589934593
  //   example 7: intval('0xff', 0)
  //   returns 7: 255
  //   example 8: intval('010', 0)
  //   returns 8: 8
  let tmp, match;
  const type = typeof mixedVar;
  if (type === 'boolean') {
    return +mixedVar;
  } else if (type === 'string') {
    if (base === 0) {
      match = mixedVar.match(/^\s*0(x?)/i);
      base = match ? (match[1] ? 16 : 8) : 10;
    }
    tmp = parseInt(mixedVar, base || 10);
    return isNaN(tmp) || !isFinite(tmp) ? 0 : tmp;
  } else if (type === 'number' && isFinite(mixedVar)) {
    return mixedVar < 0 ? Math.ceil(mixedVar) : Math.floor(mixedVar);
  } else {
    return 0;
  }
};

export const isEmpty = (val) => {
  try {
    if (
      typeof val === 'undefined' ||
      val === null ||
      val === '' ||
      val === 0 ||
      (Array.isArray(val) && val.length === 0)
    ) {
      return true;
    }

    // 空对象
    if (
      Object.prototype.toString.call(val) === '[object Object]' &&
      Object.keys(val).length === 0
    ) {
      return true;
    }
  } catch {
    return true;
  }

  return false;
};

/**
 * 返回一个新对象，去掉所有“空值”属性
 * @param {Object} obj
 * @returns {Object}
 */
export const cleanShallow = (obj) => {
  if (obj === null || typeof obj !== 'object') return obj;

  return Object.entries(obj).reduce((acc, [key, val]) => {
    if (!isEmpty(val)) {
      acc[key] = val;
    }
    return acc;
  }, {});
};

/**
 * 转义 HTML 特殊字符。
 *
 * 后端返回的书籍内容、简介、搜索片段都应按纯文本处理；
 * 任何需要拼接 HTML 的场景（如搜索高亮）必须先经过本函数。
 */
export const escapeHtml = (str?: string | null) => {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    // 单引号键名与 prettier 的 quoteProps: 'consistent' 冲突，用 \u0027 规避
    '\u0027': '&#39;',
  };

  return String(str ?? '').replace(/[&<>"']/g, (c) => map[c]);
};

export const getToken = () => {
  return localStorage.getItem('token');
};

export const setToken = (token = '') => {
  if (!token) {
    localStorage.removeItem('token');
  } else {
    localStorage.setItem('token', token);
  }
};

export const clearCaches = () => {
  const items = ['topage', 'reqtoken', 'token', 'mobile', 'username'];

  items.forEach((item) => {
    localStorage.removeItem(item);
  });
};

export const setCaches = (token: string, user: any) => {
  setToken(token);

  localStorage.setItem('mobile', user.mobile);
  localStorage.setItem('username', user.username);
};

export const numCode = (seq: number) => {
  if (seq < 2) {
    return '';
  }

  const titles = [
    '⓪',
    '①',
    '②',
    '③',
    '④',
    '⑤',
    '⑥',
    '⑦',
    '⑧',
    '⑨',
    '⑩',
    '⑪',
    '⑫',
    '⑬',
    '⑭',
    '⑮',
    '⑯',
    '⑰',
    '⑱',
    '⑲',
    '⑳',
    '㉑',
    '㉒',
    '㉓',
    '㉔',
    '㉕',
    '㉖',
    '㉗',
    '㉘',
    '㉙',
    '㉚',
    '㉛',
    '㉜',
    '㉝',
    '㉞',
    '㉟',
    '㊱',
    '㊲',
    '㊳',
    '㊴',
    '㊵',
    '㊶',
    '㊷',
    '㊸',
    '㊹',
    '㊺',
    '㊻',
    '㊼',
    '㊽',
    '㊾',
    '㊿',
  ];

  return titles[seq];
};

// 全局快捷键守卫：焦点在输入控件时，不拦截方向键、回车等按键
export const isTypingTarget = (el: EventTarget | null) => {
  if (!(el instanceof HTMLElement)) {
    return false;
  }

  const tag = el.tagName;

  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
};

// 焦点在可交互元素上时，回车交给元素自身处理，不做全局跳转
export const isInteractiveTarget = (el: EventTarget | null) => {
  if (!(el instanceof HTMLElement)) {
    return false;
  }

  return (
    isTypingTarget(el) || el.closest('button, a[href], [role="button"], [role="link"]') !== null
  );
};

// 作者串按 “×” 拆分为多位作者，去掉空白项。
// 只认 “×” 一种合著分隔符：作者名里正常出现的 & / 、 等符号不拆，
// 想支持多人合著请录入成 “紫狂×弄玉”。
export const splitAuthors = (author?: string | null): string[] => {
  return (author || '')
    .split('×')
    .map((name) => name.trim())
    .filter(Boolean);
};

export * from './tap-swipe';
export * from './cover';
export * from './rate';
export * from './finish';
