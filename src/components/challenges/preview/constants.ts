/**
 * Styles injected into the sandboxed iframe for highlighting
 */
export const HIGHLIGHT_STYLES = `
  .twe-target-highlight {
    outline: 3px solid #22c55e !important;
    outline-offset: 2px;
    box-shadow: inset 0 0 0 1000px rgba(34, 197, 94, 0.1) !important;
  }
  .twe-user-match {
    outline: 2px dashed #3b82f6 !important;
    outline-offset: 1px;
    box-shadow: inset 0 0 0 1000px rgba(59, 130, 246, 0.1) !important;
  }
  .twe-hover-highlight {
    outline: 2px solid #f59e0b !important;
    outline-offset: 1px;
    cursor: pointer;
  }
  .twe-no-match {
    outline: 2px solid #ef4444 !important;
  }
  
  /* Base Styles for Challenges */
  table {
    border-collapse: collapse;
    width: 100%;
    margin: 1rem 0;
    font-size: 0.9em;
  }
  th, td {
    border: 1px solid #e5e7eb;
    padding: 0.5rem 0.75rem;
    text-align: left;
  }
  th {
    background-color: #f9fafb;
    font-weight: 600;
    color: #374151;
  }
  
  @media (prefers-color-scheme: dark) {
    th, td { border-color: #374151; }
    th {
      background-color: #1f2937;
      color: #f3f4f6;
    }
  }
  
  .grid {
    display: grid;
    gap: 1rem;
  }

  * {
    transition: outline 0.15s ease, background-color 0.15s ease;
  }
`;

const URI_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const RELATIVE_HTML_RE = /\.html(?:[?#]|$)/;

/**
 * Validates and normalizes an interactive VFS navigation path so only local
 * virtual routes (e.g. `/app/dashboard.html`, `/app/cart.html`, `cart.html`)
 * can cross the sandbox iframe bridge.
 */
export function normalizePreviewVfsPath(rawPath: string): string | null {
  if (typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed === '#') return null;
  if (
    URI_SCHEME_RE.test(trimmed) ||
    trimmed.startsWith('//') ||
    trimmed.includes('..') ||
    trimmed.includes('\\')
  ) {
    return null;
  }
  if (trimmed.startsWith('/')) return trimmed;
  if (RELATIVE_HTML_RE.test(trimmed)) {
    return `/${trimmed.replace(/^(?:\.\/)+/, '')}`;
  }
  return null;
}

/**
 * JavaScript logic injected into the sandboxed iframe
 */
export const INJECTED_SCRIPTS = `
  function normalizeVfsNavigatePath(rawPath) {
    if (typeof rawPath !== 'string') return null;
    const trimmed = rawPath.trim();
    if (!trimmed || trimmed === '#') return null;
    if (
      /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ||
      trimmed.startsWith('//') ||
      trimmed.indexOf('..') !== -1 ||
      trimmed.indexOf('\\\\') !== -1
    ) {
      return null;
    }
    if (trimmed.startsWith('/')) return trimmed;
    if (/\\.html(?:[?#]|$)/.test(trimmed)) {
      return '/' + trimmed.replace(/^(?:\\.\\/)+/, '');
    }
    return null;
  }

  let pendingVfsNavigatePath = null;
  window.__VFS_NAVIGATE__ = function(path) {
    const normalized = normalizeVfsNavigatePath(path);
    if (!normalized) return;
    if (pendingVfsNavigatePath === normalized) return;
    pendingVfsNavigatePath = normalized;
    Promise.resolve().then(function() {
      if (pendingVfsNavigatePath === normalized) {
        pendingVfsNavigatePath = null;
      }
    });
    window.parent.postMessage({ type: 'vfsNavigate', path: normalized }, '*');
  };

  function getElementPath(el) {
    const parts = [];
    while (el && el !== document.body) {
      let selector = el.tagName.toLowerCase();
      if (el.id) {
        selector += '#' + el.id;
      } else if (el.className && typeof el.className === 'string') {
        const classes = el.className.trim().split(/\\s+/).filter(c => !c.startsWith('twe-'));
        if (classes.length) {
          selector += '.' + classes.join('.');
        }
      }
      parts.unshift(selector);
      el = el.parentElement;
    }
    return parts.join(' > ');
  }

  function clearHighlights() {
    document.querySelectorAll('.twe-user-match, .twe-target-highlight')
      .forEach(el => {
        el.classList.remove('twe-user-match', 'twe-target-highlight');
      });
  }

  function highlightElements(selector, selectorType, className, targetSelector, targetSelectorType) {
    clearHighlights();
    if (!selector) return;

    try {
      let elements = [];
      if (selectorType === 'css') {
        elements = document.querySelectorAll(selector);
      } else {
        const result = document.evaluate(
          selector, 
          document, 
          null, 
          XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, 
          null
        );
        for (let i = 0; i < result.snapshotLength; i++) {
          elements.push(result.snapshotItem(i));
        }
      }

      elements.forEach(el => {
        if (el && el.classList) {
          el.classList.add(className);
        }
      });

      window.parent.postMessage({ 
        type: 'matchCount', 
        count: elements.length 
      }, '*');

      if (targetSelector) {
        let targetElements = [];
        try {
          if (targetSelectorType === 'css') {
            targetElements = Array.from(document.querySelectorAll(targetSelector));
          } else {
            const result = document.evaluate(
              targetSelector, 
              document, 
              null, 
              XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, 
              null
            );
            for (let i = 0; i < result.snapshotLength; i++) {
              targetElements.push(result.snapshotItem(i));
            }
          }

          const userSet = new Set(Array.from(elements));
          const targetSet = new Set(targetElements);
          
          const isValid = userSet.size === targetSet.size && 
                          [...userSet].every(x => targetSet.has(x));
          
          window.parent.postMessage({
            type: 'validationResult',
            isValid,
            matchCount: elements.length || 0
          }, '*');

        } catch (err) {
          console.error('Validation error:', err);
        }
      }

    } catch (err) {
      window.parent.postMessage({ 
        type: 'matchCount', 
        count: 0,
        error: err.message 
      }, '*');
    }
  }

  function escapeLocatorValue(value) {
    return String(value).replace(/\\\\/g, '\\\\\\\\').replace(/'/g, "\\\\'");
  }

  function getImplicitRole(el) {
    const explicit = el.getAttribute && el.getAttribute('role');
    if (explicit) return explicit.trim().toLowerCase();
    const tag = el.tagName ? el.tagName.toLowerCase() : '';
    if (tag === 'button') return 'button';
    if (tag === 'a' && el.hasAttribute('href')) return 'link';
    if (/^h[1-6]$/.test(tag)) return 'heading';
    if (tag === 'textarea') return 'textbox';
    if (tag === 'select') return 'combobox';
    if (tag === 'img') return 'img';
    if (tag === 'li') return 'listitem';
    if (tag === 'nav') return 'navigation';
    if (tag === 'main') return 'main';
    if (tag === 'input') {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      if (type === 'checkbox') return 'checkbox';
      if (type === 'radio') return 'radio';
      if (type === 'button' || type === 'submit' || type === 'reset') return 'button';
      if (type === 'text' || type === 'email' || type === 'password' || type === 'search' || type === 'url' || type === 'tel') return 'textbox';
    }
    return '';
  }

  function getLabelText(el) {
    if (!el || !el.tagName) return '';
    if (el.id) {
      try {
        const linked = document.querySelector('label[for="' + el.id.replace(/"/g, '\\\\"') + '"]');
        if (linked && linked.textContent) return linked.textContent.replace(/\\s+/g, ' ').trim();
      } catch (_err) {}
    }
    const parentLabel = el.closest && el.closest('label');
    if (parentLabel && parentLabel.textContent) {
      return parentLabel.textContent.replace(/\\s+/g, ' ').trim();
    }
    return '';
  }

  function getAccessibleName(el, tag, labelText) {
    const ariaLabel = el.getAttribute && el.getAttribute('aria-label');
    if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();
    if (labelText) return labelText;
    if (tag === 'img') {
      const alt = el.getAttribute('alt');
      if (alt && alt.trim()) return alt.trim();
    }
    const text = (el.textContent || '').replace(/\\s+/g, ' ').trim();
    if (text && text.length <= 60) return text;
    if (text && text.length > 60) return text.slice(0, 57) + '...';
    return '';
  }

  function getElementInspectorInfo(el) {
    const path = getElementPath(el);
    const tag = el && el.tagName ? el.tagName.toLowerCase() : 'element';
    const id = el && el.id ? String(el.id) : '';
    const testId = el && el.getAttribute ? (el.getAttribute('data-testid') || '') : '';
    const role = el ? getImplicitRole(el) : '';
    const labelText = el ? getLabelText(el) : '';
    const placeholder = el && el.getAttribute ? (el.getAttribute('placeholder') || '') : '';
    const name = el ? getAccessibleName(el, tag, labelText) : '';
    let suggestedLocator = '';

    if (role && ['button', 'link', 'heading', 'checkbox', 'radio', 'combobox', 'status', 'alert', 'navigation', 'main', 'img'].includes(role)) {
      if (name && name.length <= 45) {
        suggestedLocator = "page.getByRole('" + escapeLocatorValue(role) + "', { name: '" + escapeLocatorValue(name) + "' })";
      } else {
        suggestedLocator = "page.getByRole('" + escapeLocatorValue(role) + "')";
      }
    } else if (labelText && (tag === 'input' || tag === 'textarea' || tag === 'select')) {
      suggestedLocator = "page.getByLabel('" + escapeLocatorValue(labelText) + "')";
    } else if (placeholder) {
      suggestedLocator = "page.getByPlaceholder('" + escapeLocatorValue(placeholder) + "')";
    } else if (testId) {
      suggestedLocator = "page.getByTestId('" + escapeLocatorValue(testId) + "')";
    } else if (name && name.length <= 45) {
      suggestedLocator = "page.getByText('" + escapeLocatorValue(name) + "')";
    }

    return {
      path,
      tag,
      role: role || undefined,
      name: name || undefined,
      testId: testId || undefined,
      id: id || undefined,
      suggestedLocator: suggestedLocator || undefined,
    };
  }

  // Event Listeners for Iframe Interactions
  document.addEventListener('click', (e) => {
    const targetEl =
      e.target && typeof e.target.closest === 'function'
        ? e.target
        : e.target && e.target.parentElement
          ? e.target.parentElement
          : null;
    const pickerEnabled = window.__TWE_PICK_LOCATOR__ !== false;
    const interceptPick = window.__TWE_PICK_INTERCEPT__ === true;

    if (pickerEnabled && targetEl) {
      const path = getElementPath(targetEl);
      const inspector = getElementInspectorInfo(targetEl);
      if (interceptPick) {
        e.preventDefault();
        e.stopPropagation();
        if (targetEl.classList) {
          targetEl.classList.remove('twe-hover-highlight');
        }
        window.parent.postMessage({ type: 'elementClick', path, inspector }, '*');
        return;
      }
      window.parent.postMessage({ type: 'elementClick', path, inspector }, '*');
    }
    
    // Intercept Links for VFS
    const link = targetEl ? targetEl.closest('a[href]') : null;
    if (link && !link.getAttribute('target')) {
      const href = link.getAttribute('href');
      const normalizedHref = normalizeVfsNavigatePath(href);
      if (normalizedHref) {
        e.preventDefault();
        window.__VFS_NAVIGATE__(normalizedHref);
      }
    }
  }, true);

  document.addEventListener('mouseover', (e) => {
    if (window.__TWE_PICK_LOCATOR__ === false) return;
    if (e.target && e.target !== document.body && e.target.classList) {
      e.target.classList.add('twe-hover-highlight');
      const path = getElementPath(e.target);
      const inspector = getElementInspectorInfo(e.target);
      window.parent.postMessage({ type: 'elementHover', path, inspector }, '*');
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (window.__TWE_PICK_LOCATOR__ === false) return;
    if (e.target && e.target.classList) {
      e.target.classList.remove('twe-hover-highlight');
    }
    window.parent.postMessage({ type: 'elementHover', path: null, inspector: null }, '*');
  });

  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!form || typeof form.getAttribute !== 'function') return;
    const action = form.getAttribute('action');
    if (!action || action === '#' || action.trim() === '') {
      e.preventDefault();
      return;
    }
    const normalizedAction = normalizeVfsNavigatePath(action);
    if (normalizedAction) {
      e.preventDefault();
      window.__VFS_NAVIGATE__(normalizedAction);
    }
  }, true);

  document.addEventListener('error', (e) => {
    const target = e.target;
    if (target && target.tagName === 'IMG' && !target.src.includes('placehold.co')) {
      const altText = target.alt || 'Image';
      target.src = 'https://placehold.co/600x400?text=' + encodeURIComponent(altText);
      target.style.objectFit = 'cover';
    }
  }, true);

  // Parent Message Listener
  window.addEventListener('message', (e) => {
    if (!e.data || typeof e.data !== 'object') return;
    if (e.data.type === 'highlight') {
      highlightElements(
        e.data.selector, 
        e.data.selectorType, 
        e.data.className,
        e.data.targetSelector,
        e.data.targetSelectorType
      );
    } else if (e.data.type === 'clearHighlights') {
      clearHighlights();
    } else if (e.data.type === 'setPickLocator') {
      window.__TWE_PICK_LOCATOR__ = Boolean(e.data.enabled);
      window.__TWE_PICK_INTERCEPT__ = Boolean(e.data.intercept);
      if (!e.data.enabled) {
        document.querySelectorAll('.twe-hover-highlight').forEach(el => {
          el.classList.remove('twe-hover-highlight');
        });
        window.parent.postMessage({ type: 'elementHover', path: null, inspector: null }, '*');
      }
    }
  });
`;
