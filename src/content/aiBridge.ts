import { logger } from '../lib/logger';

logger.log('AI Bridge loaded in Main World');

interface AIRequest {
  action: 'CHECK_AI' | 'PROMPT_AI' | 'WARM_UP' | 'SET_DEBUG';
  id: string;
  payload?: any;
}

let globalSession: any = null;

/**
 * Retrieves or creates an AI session.
 *
 * @returns {Promise<any>} A promise that resolves to the AI session.
 * @throws {Error} If the AI model is missing.
 */
async function getSession() {
  if (globalSession) return globalSession;

  const ai = (window as any).ai || (self as any).ai;
  const LM = (self as any).LanguageModel;

  if (LM) {
    globalSession = await LM.create();
  } else if (ai && ai.languageModel) {
    globalSession = await ai.languageModel.create();
  } else {
    throw new Error('AI_MISSING');
  }
  return globalSession;
}

window.addEventListener('message', async (event) => {
  if (
    event.source !== window ||
    !event.data ||
    event.data.source !== 'SNEAKY_CONTENT'
  ) {
    return;
  }

  const request = event.data as AIRequest;
  const { action, id, payload } = request;

  try {
    if (action === 'SET_DEBUG') {
      logger.setEnabled(payload.enabled);
      logger.log('Bridge debug logging enabled:', payload.enabled);
      return;
    } else if (action === 'CHECK_AI') {
      const ai = (window as any).ai || (self as any).ai;
      const LM = (self as any).LanguageModel;

      let available = false;
      let status = 'missing';

      if (LM) {
        available = true;
        try {
          if (typeof LM.capabilities === 'function') {
            const caps = await LM.capabilities();
            status = caps.available;
          } else if (typeof (LM as any).availability === 'function') {
            const avail = await (LM as any).availability();
            status =
              typeof avail === 'string' ? avail : (avail as any).available;
          } else {
            status = 'readily';
          }
        } catch (e: any) {
          status = 'error_caps: ' + e.message;
        }
      } else if (ai && ai.languageModel) {
        available = true;
        try {
          const caps = await ai.languageModel.capabilities();
          status = caps.available;
        } catch {
          status = 'error_caps';
        }
      }

      window.postMessage(
        {
          source: 'SNEAKY_BRIDGE',
          id,
          result: { available, status },
        },
        '*',
      );
    } else if (action === 'WARM_UP') {
      try {
        await getSession();
        logger.log('Model warmed up!');
      } catch (e) {
        logger.warn('Warmup failed', e);
      }
    } else if (action === 'PROMPT_AI') {
      const session = await getSession();
      const result = await session.prompt(payload.prompt);

      window.postMessage(
        {
          source: 'SNEAKY_BRIDGE',
          id,
          result,
        },
        '*',
      );
    }
  } catch (err: any) {
    window.postMessage(
      {
        source: 'SNEAKY_BRIDGE',
        id,
        error: err.message || String(err),
      },
      '*',
    );
  }
});
