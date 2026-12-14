import postcss from 'postcss';

const channel = /(?:\d*\.)?\d+%?/;
const triplet = new RegExp(`\\brgb\\((${channel.source})\\s+(${channel.source})\\s+(${channel.source})(?:\\s*/\\s*(var\\([^)]*\\)|[\\d.%]+))?\\)`, 'g');
const palette = /\brgb\((var\(--color-[\w-]+\))\s*\/\s*(var\([^)]*\)|[\d.%]+)\)/g;

function rewriteColor(value) {
  const alpha = (a) => a.endsWith('%') ? String(Number(a.slice(0, -1)) / 100) : a;
  return value
    .replace(triplet, (_match, r, g, b, a) => a ? `rgba(${r}, ${g}, ${b}, ${alpha(a)})` : `rgb(${r}, ${g}, ${b})`)
    .replace(palette, (_match, rgb, a) => `rgba(${rgb}, ${alpha(a)})`);
}

export function compatibilityCss(source) {
  const root = postcss.parse(source);
  root.walkComments((comment) => comment.remove());
  const display = new Map();
  root.walkRules((rule) => {
    rule.walkDecls('display', (decl) => display.set(rule.selector, decl.value));
  });
  root.walkRules((rule) => {
    rule.selector = rule.selector
      // The XHS build adds these classes in the editor; the Web build keeps its original :has() rules.
      .replaceAll(':has(.inspector-input[aria-invalid="true"])', '.is-invalid')
      .replaceAll(':has(.avatar-range:focus-visible)', '.is-focused')
      .replace(/:where\((\[[^\]]+\])\)/g, '$1')
      .replace('[hidden]:where(:not([hidden="until-found"]))', '[hidden]:not([hidden="until-found"])');
    if (rule.selector.includes('::file-selector-button')) {
      rule.cloneBefore({ selector: rule.selector.replaceAll('::file-selector-button', '::-webkit-file-upload-button') });
    }
    if (rule.selector.includes(':focus-visible') && !rule.selector.includes(':focus-within')) {
      rule.cloneBefore({ selector: rule.selector.replaceAll(':focus-visible', ':focus') });
    }
    // Scoped component selectors are already expanded by Vue. Keep fallbacks adjacent to the original rules.
    const layout = rule.nodes.find((node) => node.prop === 'display')?.value ?? display.get(rule.selector);
    const gaps = rule.nodes.filter((node) => /^(?:row-|column-)?gap$/.test(node.prop || ''));
    if (layout === 'grid' || layout === 'inline-grid' || /\.studio-workspace/.test(rule.selector)) {
      for (const node of gaps) node.cloneBefore({ prop: 'grid-' + node.prop });
    } else if ((layout === 'flex' || layout === 'inline-flex') && gaps.length) {
      const attr = rule.nodes.find((node) => node.prop === 'flex-direction')?.value;
      const wraps = rule.nodes.some((node) => node.prop === 'flex-wrap' && node.value !== 'nowrap');
      const children = (prefix) => rule.selectors.map((selector) => `${prefix} ${selector} > *${wraps ? '' : ' + *'}`);
      const fallback = postcss.rule({ selectors: children('html:not(.supports-flex-gap)') });
      for (const node of gaps) {
        const [row, column = row] = node.value.split(/\s+/);
        if (node.prop !== 'row-gap' && (attr !== 'column' || node.prop === 'column-gap')) fallback.append({ prop: 'margin-left', value: column });
        if (node.prop !== 'column-gap' && (attr === 'column' || wraps || node.prop === 'row-gap')) fallback.append({ prop: 'margin-top', value: row });
      }
      if (fallback.nodes.length) rule.after(fallback);
    }
  });
  root.walkDecls((decl) => {
    if (decl.prop.startsWith('--color-') && /^\d+ \d+ \d+$/.test(decl.value)) decl.value = decl.value.replace(/ /g, ', ');
    else decl.value = rewriteColor(decl.value);
    if (decl.prop === 'inset' && /^0(?:px)?$/.test(decl.value)) {
      for (const direction of ['top','right','bottom','left']) decl.cloneBefore({ prop: direction });
      decl.remove();
    }
    if (decl.prop === 'place-items' || decl.prop === 'place-content') {
      const [align, justify = align] = decl.value.split(/\s+/);
      const suffix = decl.prop.slice(6);
      decl.cloneBefore({ prop: 'align-' + suffix, value: align });
      decl.cloneBefore({ prop: 'justify-' + suffix, value: justify });
    }
    if (decl.prop === 'backdrop-filter' || decl.prop === '-webkit-backdrop-filter') {
      if (decl.parent.type !== 'rule' || decl.parent.parent?.name === 'supports') return;
      const sourceRule = decl.parent;
      const enhancement = postcss.atRule({ name: 'supports', params: '((-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px)))' });
      const rule = postcss.rule({ selector: sourceRule.selector });
      if (decl.prop === 'backdrop-filter') rule.append(decl.clone({prop:'-webkit-backdrop-filter'}));
      rule.append(decl.clone());
      enhancement.append(rule);
      sourceRule.after(enhancement);
      decl.remove();
    }
  });
  return root.toString();
}
