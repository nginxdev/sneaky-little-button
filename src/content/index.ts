import './styles.css';
import { logger } from '../lib/logger';

logger.log('Content script loaded');

/**
 * Initializes the logger based on chrome storage settings.
 */
chrome.storage.local.get(['debugLogging'], (result) => {
  const enabled = result.debugLogging || false;
  logger.setEnabled(enabled);
  logger.log('Debug logging enabled:', enabled);

  setTimeout(() => callBridge('SET_DEBUG', { enabled }).catch(() => {}), 1000);
});

/**
 * Updates logger settings when storage changes.
 */
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.debugLogging) {
    const enabled = changes.debugLogging.newValue;
    logger.setEnabled(enabled);
    callBridge('SET_DEBUG', { enabled }).catch(() => {});
  }
});

const script = document.createElement('script');
script.src = chrome.runtime.getURL('assets/aiBridge.js');
script.onload = function () {
  (this as HTMLScriptElement).remove();
};
(document.head || document.documentElement).appendChild(script);

/**
 * Sends a message to the AI Bridge in the main world.
 *
 * @param {('CHECK_AI' | 'PROMPT_AI' | 'WARM_UP' | 'SET_DEBUG')} action - The action to perform.
 * @param {any} [payload] - Optional payload for the action.
 * @returns {Promise<any>} A promise that resolves with the bridge response.
 */
const callBridge = (
  action: 'CHECK_AI' | 'PROMPT_AI' | 'WARM_UP' | 'SET_DEBUG',
  payload?: any,
): Promise<any> => {
  return new Promise((resolve, reject) => {
    const id = Math.random().toString(36).substring(7);
    const handler = (event: MessageEvent) => {
      if (
        event.source === window &&
        event.data &&
        event.data.source === 'SNEAKY_BRIDGE' &&
        event.data.id === id
      ) {
        window.removeEventListener('message', handler);
        if (event.data.error) reject(new Error(event.data.error));
        else resolve(event.data.result);
      }
    };
    window.addEventListener('message', handler);
    window.postMessage({ source: 'SNEAKY_CONTENT', action, id, payload }, '*');

    setTimeout(() => {
      window.removeEventListener('message', handler);
      reject(new Error('TIMEOUT'));
    }, 30000);
  });
};

setTimeout(
  () =>
    callBridge('WARM_UP').catch((err) => logger.log('Warmup ignored:', err)),
  1000,
);

/**
 * Listens for messages from the popup or background script.
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'CHECK_AI_STATUS') {
    callBridge('CHECK_AI')
      .then((status) => {
        sendResponse({ available: status.available, status: status.status });
      })
      .catch((err) => {
        sendResponse({
          available: false,
          status: 'bridge_error',
          error: err.message,
        });
      });
    return true;
  }
});

let observer: MutationObserver | null = null;
let scanMode: 'manual' | 'auto' = 'auto';
let autoScanTimeout: NodeJS.Timeout | null = null;
let foundLink: HTMLAnchorElement | null = null;

/**
 * Loads the initial scan mode from storage.
 */
let isEnabled = true;

/**
 * Loads the initial scan mode and enabled state from storage.
 */
chrome.storage.local.get(['scanMode', 'isEnabled'], (result) => {
  if (result.scanMode) {
    scanMode = result.scanMode;
    logger.log('Initial scanMode:', scanMode);
  }

  // Default to true if undefined
  isEnabled = result.isEnabled !== false;
  logger.log('Extension Enabled:', isEnabled);

  if (isEnabled) {
    if (scanMode === 'auto') {
      const btns = document.querySelectorAll('.sneaky-unsubscribe-btn');
      btns.forEach((b) => {
        if (b.getAttribute('data-state') === 'idle') {
          updateButtonVisuals(b as HTMLElement, 'idle');
        }
      });
    }
    startObserver();
    injectButton();
  } else {
    stopObserver();
    removeButtons();
  }
});

/**
 * Updates scan mode and enabled state when storage changes.
 */
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    if (changes.scanMode) {
      scanMode = changes.scanMode.newValue;
      logger.log('ScanMode changed to:', scanMode);

      if (isEnabled) {
        const btns = document.querySelectorAll('.sneaky-unsubscribe-btn');
        btns.forEach((b) => {
          if (b.getAttribute('data-state') === 'idle') {
            updateButtonVisuals(b as HTMLElement, 'idle');
          }
        });
      }
    }

    if (changes.isEnabled) {
      isEnabled = changes.isEnabled.newValue;
      logger.log('Enabled state changed to:', isEnabled);

      if (isEnabled) {
        startObserver();
        injectButton();
      } else {
        stopObserver();
        removeButtons();
      }
    }
  }
});

const ACTION_BAR_SELECTOR = '.gH';
const EMAIL_BODY_SELECTOR = '.a3s';

/**
 * Creates the unsubscribe button element.
 *
 * @returns {HTMLDivElement} The created button element.
 */
function createButton() {
  const btn = document.createElement('div');
  btn.className =
    'T-I J-J5-Ji T-I-Js-Gs T-I-ax7 T-I-Js-IF sneaky-unsubscribe-btn';
  btn.setAttribute('role', 'button');
  btn.setAttribute('data-tooltip', 'Sneaky Unsubscribe');

  foundLink = null;

  updateButtonVisuals(btn, 'idle');

  btn.addEventListener('click', handleButtonClick);
  return btn;
}

/**
 * Updates the visual state of the button.
 *
 * @param {HTMLElement} btn - The button element.
 * @param {'idle' | 'scanning' | 'found' | 'not-found'} state - The new state.
 */
function updateButtonVisuals(
  btn: HTMLElement,
  state: 'idle' | 'scanning' | 'found' | 'not-found',
) {
  btn.setAttribute('data-state', state);

  btn.innerHTML = '';
  btn.style.cursor = 'pointer';
  btn.style.backgroundColor = '#ea4335';
  btn.style.color = '#fff';
  btn.style.pointerEvents = 'auto';
  btn.style.opacity = '1';

  if (state === 'idle') {
    if (scanMode === 'auto') {
      const spinner = document.createElement('div');
      spinner.className = 'sneaky-spinner';
      btn.appendChild(spinner);
      const text = document.createTextNode(' Auto Scan...');
      btn.appendChild(text);
      btn.style.cursor = 'wait';
      btn.style.pointerEvents = 'none';
      btn.style.opacity = '0.8';
    } else {
      btn.textContent = 'Scan for Unsubscribe';
    }
  } else if (state === 'scanning') {
    const spinner = document.createElement('div');
    spinner.className = 'sneaky-spinner';
    btn.appendChild(spinner);
    const text = document.createTextNode(' Scanning...');
    btn.appendChild(text);
    btn.style.cursor = 'wait';
    btn.style.pointerEvents = 'none';
    btn.style.opacity = '0.8';
  } else if (state === 'found') {
    btn.textContent = 'Unsubscribe';
  } else if (state === 'not-found') {
    btn.textContent = 'No Link Found';
    btn.style.backgroundColor = '#666';
    btn.style.cursor = 'default';
  }
}

/**
 * Handles clicks on the unsubscribe button.
 *
 * @param {Event} e - The click event.
 */
async function handleButtonClick(e: Event) {
  e.preventDefault();
  e.stopPropagation();
  const btn = e.currentTarget as HTMLElement;
  const state = btn.getAttribute('data-state');

  if (scanMode === 'auto') {
    if (foundLink) {
      foundLink.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.open(foundLink.href, '_blank');
    }
  } else {
    if (state === 'found' && foundLink) {
      foundLink.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.open(foundLink.href, '_blank');
      return;
    }

    if (state === 'scanning') return;

    updateButtonVisuals(btn, 'scanning');

    const link = await scanEmail(true);

    if (link) {
      foundLink = link;

      link.style.border = '3px solid #ea4335';
      link.style.backgroundColor = 'yellow';
      link.scrollIntoView({ behavior: 'smooth', block: 'center' });

      window.open(link.href, '_blank');

      updateButtonVisuals(btn, 'found');
    } else {
      updateButtonVisuals(btn, 'not-found');
    }
  }
}

/**
 * Scans the email body for unsubscribe links.
 *
 * @param {boolean} interactive - Whether the scan was triggered interactively (allows alerts).
 * @returns {Promise<HTMLAnchorElement | null>} The found unsubscribe link, or null.
 */
async function scanEmail(
  interactive: boolean,
): Promise<HTMLAnchorElement | null> {
  try {
    const emailBody = document.querySelector(EMAIL_BODY_SELECTOR);
    if (!emailBody) {
      if (interactive) throw new Error('BODY_NOT_FOUND');
      return null;
    }

    const links = Array.from(emailBody.querySelectorAll('a')).filter(
      (a) =>
        a.href &&
        !a.href.startsWith('mailto:') &&
        !a.href.startsWith('javascript:'),
    );

    if (links.length === 0) {
      if (interactive) throw new Error('NO_LINKS');
      return null;
    }

    let targetIndex = -1;
    const method = 'AI';

    try {
      const linkList = links
        .map((link, index) => {
          const text = (link.textContent || '').replace(/\s+/g, ' ').trim();
          return `[${index}] Text: "${text}" | URL: "${link.href}"`;
        })
        .join('\n');

      const DEFAULT_PROMPT = `
Analyze the following list of links from an email. 
Identify the ONE link that is specifically for "Unsubscribing" or managing email frequency/preferences.
Look for text like:
- "Unsubscribe"
- "Opt out"
- "Manage preferences"
- "Notification settings"
- "Email settings"
or similar intent in any language.

Return ONLY the index number (e.g., 5). If no such link is found, return -1.

Links:
{{LINKS}}
`;
      let promptTemplate = DEFAULT_PROMPT;
      const storage = await chrome.storage.local.get(['customPrompt']);
      if (storage?.customPrompt) promptTemplate = storage.customPrompt;

      const prompt = promptTemplate.replace('{{LINKS}}', linkList);
      if (interactive) logger.log('Sending prompt to Bridge...', prompt);

      const result = await callBridge('PROMPT_AI', { prompt });
      if (interactive) logger.log('AI Response:', result);
      targetIndex = parseInt(result.trim(), 10);
    } catch (aiError) {
      logger.error('AI Failed', aiError);
      if (interactive) {
        alert(
          'AI Scan Failed: ' +
            (aiError instanceof Error ? aiError.message : String(aiError)),
        );
      }
      return null;
    }

    if (!isNaN(targetIndex) && targetIndex >= 0 && targetIndex < links.length) {
      const targetLink = links[targetIndex];
      logger.log(`Target found via ${method}!`, targetLink);
      return targetLink;
    } else {
      if (interactive) alert(`No unsubscribe link found (${method}).`);
      return null;
    }
  } catch (err: unknown) {
    logger.error('Error:', err);
    if (interactive)
      alert(`Error: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

/**
 * Injects the unsubscribe button into the Gmail action bar.
 */
function injectButton() {
  if (document.querySelector('.sneaky-unsubscribe-btn')) return;

  const actionBars = document.querySelectorAll(ACTION_BAR_SELECTOR);

  for (let i = 0; i < actionBars.length; i++) {
    const bar = actionBars[i] as HTMLElement;

    if (bar.offsetParent === null) continue;

    logger.log(`Injecting button into bar [${i}]`);
    const btn = createButton();
    bar.appendChild(btn);

    if (scanMode === 'auto') {
      triggerAutoScan(btn);
    }

    return;
  }
}

/**
 * Triggers an automatic scan if enabled.
 *
 * @param {HTMLElement} [btn] - Optional button element reference.
 */
function triggerAutoScan(btn?: HTMLElement) {
  if (scanMode !== 'auto') return;

  if (!btn) {
    const b = document.querySelector('.sneaky-unsubscribe-btn') as HTMLElement;
    if (b) btn = b;
    else return;
  }

  const state = btn.getAttribute('data-state');
  if (state === 'scanning' || state === 'found' || state === 'not-found') {
    return;
  }

  if (autoScanTimeout) clearTimeout(autoScanTimeout);
  autoScanTimeout = setTimeout(async () => {
    if (btn!.getAttribute('data-state') !== 'idle') return;

    if (document.querySelector(EMAIL_BODY_SELECTOR)) {
      logger.log('Triggering auto-scan...');
      updateButtonVisuals(btn!, 'scanning');

      const link = await scanEmail(false);
      if (link) {
        foundLink = link;
        updateButtonVisuals(btn!, 'found');
        link.style.border = '3px solid #ea4335';
        link.style.backgroundColor = 'yellow';
      } else {
        updateButtonVisuals(btn!, 'not-found');
      }
    }
  }, 1000);
}

/**
 * Starts the MutationObserver to detect Gmail changes.
 */
function stopObserver() {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
}

function removeButtons() {
  const btns = document.querySelectorAll('.sneaky-unsubscribe-btn');
  btns.forEach((b) => b.remove());
}

/**
 * Starts the MutationObserver to detect Gmail changes.
 */
function startObserver() {
  if (observer) return; // Already started

  observer = new MutationObserver(() => {
    injectButton();
    triggerAutoScan();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

// Initial calls are now handled in chrome.storage.local.get
// startObserver();
// injectButton();
