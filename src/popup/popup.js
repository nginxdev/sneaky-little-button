document.addEventListener('DOMContentLoaded', async () => {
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

  // UI Elements
  const statusDiv = document.getElementById('status');
  const helpDiv = document.getElementById('help');
  const checkAgainBtn = document.getElementById('check-again');

  const toggleSettingsBtn = document.getElementById('toggle-settings');
  const settingsContent = document.getElementById('settings-content');
  const promptInput = document.getElementById('prompt-input');
  const saveBtn = document.getElementById('save-prompt');
  const resetBtn = document.getElementById('reset-prompt');
  const saveStatus = document.getElementById('save-status');

  // Settings Logic
  toggleSettingsBtn.addEventListener('click', () => {
    settingsContent.classList.toggle('hidden');
    const isHidden = settingsContent.classList.contains('hidden');
    toggleSettingsBtn.textContent = isHidden
      ? '⚙️ Settings (Custom Prompt) ▼'
      : '⚙️ Settings (Custom Prompt) ▲';
  });

  // Load Prompt
  chrome.storage.local.get(['customPrompt'], (result) => {
    promptInput.value = result.customPrompt || DEFAULT_PROMPT;
  });

  // Save Prompt
  saveBtn.addEventListener('click', () => {
    if (!promptInput.value.includes('{{LINKS}}')) {
      saveStatus.textContent =
        'Error: Prompt must contain {{LINKS}} placeholder.';
      saveStatus.style.color = 'red';
      return;
    }
    chrome.storage.local.set({ customPrompt: promptInput.value }, () => {
      saveStatus.textContent = 'Saved!';
      saveStatus.style.color = 'green';
      setTimeout(() => (saveStatus.textContent = ''), 2000);
    });
  });

  // Reset Prompt
  resetBtn.addEventListener('click', () => {
    if (confirm('Reset prompt to default?')) {
      promptInput.value = DEFAULT_PROMPT;
      chrome.storage.local.remove(['customPrompt'], () => {
        saveStatus.textContent = 'Reset to default.';
        saveStatus.style.color = 'blue';
        setTimeout(() => (saveStatus.textContent = ''), 2000);
      });
    }
  });

  async function checkAI() {
    statusDiv.textContent = 'Checking AI Status...';
    statusDiv.className = 'status-container'; // Reset classes

    try {
      if (!window.ai || !window.ai.languageModel) {
        throw new Error('Window.ai API not found');
      }

      const capabilities = await window.ai.languageModel.capabilities();

      if (capabilities.available === 'readily') {
        statusDiv.textContent = '✅ AI Model Ready';
        statusDiv.classList.add('status-ok');
        helpDiv.classList.add('hidden');
      } else {
        throw new Error(`Model state: ${capabilities.available}`);
      }
    } catch (e) {
      console.error(e);
      statusDiv.textContent = '❌ AI Model Missing/Not Ready';
      statusDiv.classList.add('status-error');
      helpDiv.classList.remove('hidden');
    }
  }

  checkAgainBtn.addEventListener('click', checkAI);

  // Initial check
  checkAI();
});
