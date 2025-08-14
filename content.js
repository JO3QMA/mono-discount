(() => {
  const DISCOUNT_RATE = 0.15;
  const ANNOTATION_ATTR = 'data-monoprice-annotation';
  const STORAGE_KEY = 'campaign_code_value';
  const STORAGE_KEY_DISCOUNT = 'discount_rate_percent';
  const STORAGE_KEY_TAX = 'tax_rate_percent';

  let discountRate = DISCOUNT_RATE;
  let taxRate = 0.10;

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
    const discounted = Math.round(price * (1 - discountRate));
    const taxIncluded = Math.round(discounted * (1 + taxRate));
    return taxIncluded;
  };

  const annotatePriceElement = (el) => {
    if (!isElement(el)) return;
    const isDetailPriceMd = el.matches('span.Price.Price--Md');
    const isDetailPriceLg = el.matches('span.Price.Price--Lg');
    const isDetailPrice = isDetailPriceMd || isDetailPriceLg;
    const isBasketPrice = el.matches('td.BasketItemAmount__Content span.Price.u-FontSize--Md');
    if (!isDetailPrice && !isBasketPrice) return;

    const text = el.textContent?.trim() ?? '';
    const price = parsePriceFromText(text);
    if (!price || price <= 0) return;

    const discounted = computeDiscountedPrice(price);
    if (!discounted) return;

    const percentLabel = `${Math.round(discountRate * 100)}%税込`;

    // Strike-through original price
    el.style.textDecoration = 'line-through';

    if (isDetailPrice) {
      // Detail page: add line break then discounted price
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
        discountedSpan.textContent = `(-${percentLabel}: ${formatJPY(discounted)})`;
        discountedSpan.style.fontSize = '1rem';
        return;
      }

      const br = document.createElement('br');
      br.setAttribute(ANNOTATION_ATTR, 'br');

      const span = document.createElement('span');
      span.setAttribute(ANNOTATION_ATTR, 'discounted');
      span.style.color = '#C62828';
      span.style.fontWeight = '600';
      span.style.whiteSpace = 'nowrap';
      span.style.fontSize = '1rem';
      span.textContent = `(-${percentLabel}: ${formatJPY(discounted)})`;

      if (el.nextSibling) {
        el.parentNode?.insertBefore(br, el.nextSibling);
        el.parentNode?.insertBefore(span, br.nextSibling);
      } else {
        el.parentNode?.appendChild(br);
        el.parentNode?.appendChild(span);
      }
    } else if (isBasketPrice) {
      // Basket item: inline (no line break)
      const nextEl = el.nextElementSibling;
      if (nextEl && nextEl.getAttribute && nextEl.getAttribute(ANNOTATION_ATTR) === 'discounted') {
        nextEl.textContent = `(-${percentLabel}: ${formatJPY(discounted)})`;
        nextEl.style.fontSize = '1rem';
        return;
      }

      const span = document.createElement('span');
      span.setAttribute(ANNOTATION_ATTR, 'discounted');
      span.style.marginLeft = '0.5em';
      span.style.color = '#C62828';
      span.style.fontWeight = '600';
      span.style.whiteSpace = 'nowrap';
      span.style.fontSize = '1rem';
      span.textContent = `(-${percentLabel}: ${formatJPY(discounted)})`;

      if (el.nextSibling) {
        el.parentNode?.insertBefore(span, el.nextSibling);
      } else {
        el.parentNode?.appendChild(span);
      }
    }
  };

  const isTargetPriceEl = (el) => isElement(el) && (
    el.matches('span.Price.Price--Md') ||
    el.matches('span.Price.Price--Lg') ||
    el.matches('td.BasketItemAmount__Content span.Price.u-FontSize--Md')
  );

  const scanInitial = () => {
    const candidates = document.querySelectorAll('span.Price.Price--Md, span.Price.Price--Lg, td.BasketItemAmount__Content span.Price.u-FontSize--Md');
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
            const descendants = node.querySelectorAll ? node.querySelectorAll('span.Price.Price--Md, span.Price.Price--Lg, td.BasketItemAmount__Content span.Price.u-FontSize--Md') : [];
            for (const d of descendants) annotatePriceElement(d);
          });
        } else if (m.type === 'characterData') {
          const el = m.target?.parentElement?.closest?.('span.Price.Price--Md, span.Price.Price--Lg, td.BasketItemAmount__Content span.Price.u-FontSize--Md');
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

  const loadSettings = async () => {
    try {
      const { [STORAGE_KEY_DISCOUNT]: pct, [STORAGE_KEY_TAX]: tax } = await chrome.storage.sync.get({ [STORAGE_KEY_DISCOUNT]: 15, [STORAGE_KEY_TAX]: 10 });
      const discountNumeric = Number(pct);
      const taxNumeric = Number(tax);
      if (Number.isFinite(discountNumeric)) {
        const clamped = Math.max(0, Math.min(100, discountNumeric));
        discountRate = clamped / 100;
      } else {
        discountRate = DISCOUNT_RATE;
      }
      if (Number.isFinite(taxNumeric)) {
        const clamped = Math.max(0, Math.min(100, taxNumeric));
        taxRate = clamped / 100;
      } else {
        taxRate = 0.10;
      }
    } catch (_e) {
      discountRate = DISCOUNT_RATE;
      taxRate = 0.10;
    }
  };

  const tryFillCampaignCode = async () => {
    try {
      const { [STORAGE_KEY]: code } = await chrome.storage.sync.get({ [STORAGE_KEY]: '' });
      if (!code) return;
      const input = document.querySelector('input#campaign_code_input');
      if (!input) return;
      if (input instanceof HTMLInputElement) {
        if (input.value !== code) {
          input.value = code;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    } catch (e) {
      // ignore
    }
  };

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      loadSettings().then(() => {
        scanInitial();
        observeMutations();
        tryFillCampaignCode();
      });
    });
  } else {
    loadSettings().then(() => {
      scanInitial();
      observeMutations();
      tryFillCampaignCode();
    });
  }
})();
