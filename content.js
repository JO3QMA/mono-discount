(() => {
  const DISCOUNT_RATE = 0.15;
  const ANNOTATION_ATTR = 'data-monoprice-annotation';

  const isElement = (node) => node && node.nodeType === Node.ELEMENT_NODE;

  const formatJPY = (value) => {
    try {
      return value.toLocaleString('ja-JP', { style: 'currency', currency: 'JPY' });
    } catch (e) {
      return `¥${Number(value).toLocaleString('ja-JP')}`;
    }
  };

  const parsePriceFromText = (text) => {
    if (!text) return null;
    // Examples: "¥1,234", "￥12,345", "12,345円", "1,234 (税抜)"
    const yenMarkMatch = text.match(/[¥￥]\s*([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)/);
    if (yenMarkMatch && yenMarkMatch[1]) {
      return Number(yenMarkMatch[1].replace(/,/g, ''));
    }
    const yenSuffixMatch = text.match(/([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)\s*円/);
    if (yenSuffixMatch && yenSuffixMatch[1]) {
      return Number(yenSuffixMatch[1].replace(/,/g, ''));
    }
    // Fallback: any standalone number that looks like a price (4+ digits)
    const numericFallback = text.match(/([0-9]{1,3}(?:,[0-9]{3})+)/);
    if (numericFallback && numericFallback[1]) {
      return Number(numericFallback[1].replace(/,/g, ''));
    }
    return null;
  };

  const computeDiscountedPrice = (price) => {
    if (!Number.isFinite(price)) return null;
    const discounted = Math.round(price * (1 - DISCOUNT_RATE));
    return discounted;
  };

  const annotatePriceElement = (el) => {
    if (!isElement(el)) return;
    if (!el.matches('span.Price.Price--Md')) return;

    const text = el.textContent?.trim() ?? '';
    const price = parsePriceFromText(text);
    if (!price || price <= 0) return;

    const discounted = computeDiscountedPrice(price);
    if (!discounted) return;

    // Strike-through original price
    el.style.textDecoration = 'line-through';

    // Find existing annotation (with optional <br>) and update if present
    let nextEl = el.nextElementSibling;
    let discountedSpan = null;
    if (nextEl && nextEl.getAttribute && nextEl.getAttribute(ANNOTATION_ATTR) === 'discounted') {
      discountedSpan = nextEl;
    } else if (nextEl && nextEl.tagName === 'BR') {
      const maybeSpan = nextEl.nextElementSibling;
      if (maybeSpan && maybeSpan.getAttribute && maybeSpan.getAttribute(ANNOTATION_ATTR) === 'discounted') {
        discountedSpan = maybeSpan;
      }
    }

    if (discountedSpan) {
      discountedSpan.textContent = `(-15%: ${formatJPY(discounted)})`;
      discountedSpan.style.fontSize = '1rem';
      return;
    }

    // Create a line break and discounted price element
    const br = document.createElement('br');
    br.setAttribute(ANNOTATION_ATTR, 'br');

    const span = document.createElement('span');
    span.setAttribute(ANNOTATION_ATTR, 'discounted');
    span.style.color = '#C62828';
    span.style.fontWeight = '600';
    span.style.whiteSpace = 'nowrap';
    span.style.fontSize = '1rem';
    span.textContent = `(-15%: ${formatJPY(discounted)})`;

    if (el.nextSibling) {
      el.parentNode?.insertBefore(br, el.nextSibling);
      el.parentNode?.insertBefore(span, br.nextSibling);
    } else {
      el.parentNode?.appendChild(br);
      el.parentNode?.appendChild(span);
    }
  };

  const isTargetPriceEl = (el) => isElement(el) && el.matches('span.Price.Price--Md');

  const scanInitial = () => {
    const candidates = document.querySelectorAll('span.Price.Price--Md');
    for (const el of candidates) {
      annotatePriceElement(el);
    }
  };

  const observeMutations = () => {
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'childList') {
          m.addedNodes.forEach((node) => {
            if (!isElement(node)) return;
            if (isTargetPriceEl(node)) annotatePriceElement(node);
            const descendants = node.querySelectorAll ? node.querySelectorAll('span.Price.Price--Md') : [];
            for (const d of descendants) annotatePriceElement(d);
          });
        } else if (m.type === 'characterData') {
          const el = m.target?.parentElement?.closest?.('span.Price.Price--Md');
          if (el) annotatePriceElement(el);
        }
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  };

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      scanInitial();
      observeMutations();
    });
  } else {
    scanInitial();
    observeMutations();
  }
})();
