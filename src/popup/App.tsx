import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Settings,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';

// ... (keep global types)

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

function App() {
  const [status, setStatus] = useState<
    'loading' | 'ready' | 'optimize' | 'missing' | 'error'
  >('loading');
  const [showSettings, setShowSettings] = useState(false);
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [saveStatus, setSaveStatus] = useState<string>('');
  const [debugEnabled, setDebugEnabled] = useState(false);
  const [scanMode, setScanMode] = useState<'manual' | 'auto'>('auto');
  const [isEnabled, setIsEnabled] = useState(true);
  const [isGmail, setIsGmail] = useState(false);
  const [debugLog, setDebugLog] = useState<string>('');

  const checkAI = async () => {
    setStatus('loading');
    const log = [];
    let localAvailable = false;

    // 0. Check if Gmail
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentTab = tabs[0];
    if (!currentTab?.url?.includes('mail.google.com')) {
      setIsGmail(false);
      log.push('Not on Gmail.');
      setDebugLog(log.join('\n'));
      return;
    }
    setIsGmail(true);
    
    // 1. Check Local (Popup)
    try {
      if ((window as any).ai && (window as any).ai.languageModel) {
        const capabilities = await (window as any).ai.languageModel.capabilities();
        log.push(`Exposed in Popup: Yes (${capabilities.available})`);
        if (capabilities.available === 'readily') {
          setStatus('ready');
          localAvailable = true;
        } else if (capabilities.available === 'after-download') {
          setStatus('optimize');
          return; 
        }
      } else {
        log.push('Exposed in Popup: No');
      }
    } catch (e: any) {
      log.push(`Popup Check Error: ${e.message}`);
    }

    if (localAvailable) {
        setDebugLog(log.join('\n'));
        return;
    }

    // 2. Check Remote (Content Script)
    log.push('Checking Active Tab...');
    try {
      if (!currentTab.id) throw new Error("No Tab ID");

      const response = await new Promise<any>((resolve) => {
        chrome.tabs.sendMessage(
          currentTab.id!,
          { action: 'CHECK_AI_STATUS' },
          (res) => {
            if (chrome.runtime.lastError) {
              resolve({ error: chrome.runtime.lastError.message });
            } else {
              resolve(res);
            }
          },
        );
      });

      if (response && response.available) {
        log.push(`Exposed in Tab: Yes (${response.status})`);
        
        if (response.available) {
          setStatus('ready');
          let msg = 'Ready';
          if (response.status === 'after-download') msg = 'Ready (Cold Start)';
          else if (String(response.status).startsWith('error'))
            msg = 'Ready (Unchecked)';

          log.push(`NOTE: AI is working in Gmail (${msg}).`);
        } else {
          setStatus('optimize');
        }
      } else {
        const err = response?.error || 'Unknown error';
        log.push(`Exposed in Tab: Error (${err})`);
        setStatus('missing');
      }
    } catch (e: any) {
      log.push(`Tab Check Error: ${e.message}`);
      setStatus('missing');
    } finally {
      setDebugLog(log.join('\n'));
    }
  };

  useEffect(() => {
    // Initial Load
    chrome.storage.local.get(['customPrompt', 'debugLogging', 'scanMode', 'isEnabled'], (result) => {
      if (result.customPrompt) setPrompt(result.customPrompt);
      if (result.debugLogging !== undefined) setDebugEnabled(result.debugLogging);
      if (result.scanMode) setScanMode(result.scanMode);
      if (result.isEnabled !== undefined) setIsEnabled(result.isEnabled);
    });
    
    checkAI();
  }, []);

  const handleEnabledChange = (checked: boolean) => {
     setIsEnabled(checked);
     chrome.storage.local.set({ isEnabled: checked });
  };

  const handleDebugChange = (checked: boolean) => {
    setDebugEnabled(checked);
    chrome.storage.local.set({ debugLogging: checked });
  };

  const handleScanModeChange = (value: 'manual' | 'auto') => {
    setScanMode(value);
    chrome.storage.local.set({ scanMode: value });
  };

  const handleSave = () => {
    if (!prompt.includes('{{LINKS}}')) {
      setSaveStatus('Error: Must contain {{LINKS}}');
      return;
    }
    chrome.storage.local.set({ customPrompt: prompt }, () => {
      setSaveStatus('Saved to storage!');
      setTimeout(() => setSaveStatus(''), 2000);
    });
  };

  const handleReset = () => {
    if (confirm('Reset to default prompt?')) {
      setPrompt(DEFAULT_PROMPT);
      chrome.storage.local.remove(['customPrompt']);
      setSaveStatus('Reset to default');
      setTimeout(() => setSaveStatus(''), 2000);
    }
  };

  const isAIReady = status === 'ready';

  return (
    <div className="w-[350px] p-2 bg-background text-foreground">
      <Card className="border-none shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-xl flex items-center gap-2 text-primary">
            Sneaky Unsubscribe
          </CardTitle>
          <CardDescription>Local AI Email Analysis</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            
          {/* 1. Global Toggle */}
          {isGmail && (
              <div className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                <span className="font-semibold text-sm">Enable Extension</span>
                <Switch 
                    checked={isEnabled} 
                    onCheckedChange={handleEnabledChange}
                    className="scale-125 origin-right" 
                />
              </div>
          )}

          {/* 2. Not Gmail View */}
          {!isGmail && (
              <div className="p-4 rounded-lg bg-orange-50 border border-orange-200 text-orange-800 text-center">
                  <p className="font-medium text-sm">Navigate to Gmail</p>
                  <p className="text-xs mt-1 opacity-80">This extension only works on mail.google.com</p>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="mt-3 bg-white"
                    onClick={() => chrome.tabs.create({ url: 'https://mail.google.com' })}
                  >
                    Open Gmail
                  </Button>
              </div>
          )}

          {/* 3. Disabled View */}
          {isGmail && !isEnabled && (
              <div className="p-4 rounded-lg bg-gray-100 border border-gray-200 text-gray-500 text-center">
                  <p className="text-sm">Extension is disabled.</p>
              </div>
          )}

          {/* 4. Enabled View */}
          {isGmail && isEnabled && (
              <>
                {/* Status Section */}
                <div
                    className={`p-4 rounded-lg flex items-center gap-3 border ${
                    status === 'ready'
                        ? 'bg-green-50 border-green-200 text-green-700 dark:bg-green-900/20 dark:border-green-800'
                        : status === 'loading'
                        ? 'bg-gray-50 border-gray-200'
                        : 'bg-destructive/10 border-destructive/20 text-destructive'
                    }`}
                >
                    {status === 'ready' && <CheckCircle2 className="h-5 w-5" />}
                    {status === 'loading' && (
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    )}
                    {(status === 'missing' || status === 'optimize' || status === 'error') && (
                    <AlertTriangle className="h-5 w-5" />
                    )}

                    <div className="font-medium text-sm">
                    {status === 'ready' && 'AI Model Ready'}
                    {status === 'loading' && 'Checking System...'}
                    {status === 'missing' && 'AI Model Missing'}
                    {status === 'optimize' && 'Model Needs Download'}
                    {status === 'error' && 'Connection Error'}
                    </div>
                </div>

                {/* Help Instructions (Only if missing) */}
                {(status === 'missing' || status === 'optimize' || status === 'error') && (
                    <div className="text-xs space-y-2 text-muted-foreground p-3 bg-muted rounded-md max-h-[300px] overflow-y-auto">
                    <p className="font-semibold text-foreground">
                        Chrome Version:{' '}
                        {navigator.userAgent.match(/Chrome\/(\d+)/)?.[1] || 'Unknown'}
                        <span className="font-normal text-muted-foreground ml-1">
                        (Requires 127+)
                        </span>
                    </p>
                    <p className="font-semibold text-foreground">
                        To enable Gemini Nano:
                    </p>
                    <ol className="list-decimal pl-4 space-y-1">
                        <li>
                        Open{' '}
                        <a
                            href="#"
                            onClick={(e) => {
                            e.preventDefault();
                            chrome.tabs.create({ url: 'chrome://flags' });
                            }}
                            className="text-primary underline font-mono"
                        >
                            chrome://flags
                        </a>
                        </li>
                        <li>
                        Enable <strong>Optimization Guide On Device</strong>{' '}
                        (BypassPerfRequirement)
                        </li>
                        <li>
                        Enable <strong>Prompt API for Gemini Nano</strong>
                        </li>
                        <li>Relaunch Chrome</li>
                        <li>
                        Go to{' '}
                        <a
                            href="#"
                            onClick={(e) => {
                            e.preventDefault();
                            chrome.tabs.create({ url: 'chrome://components' });
                            }}
                            className="text-primary underline font-mono"
                        >
                            chrome://components
                        </a>{' '}
                        and update <strong>Optimization Guide</strong>
                        </li>
                    </ol>
                    <Button
                        size="sm"
                        variant="secondary"
                        className="w-full mt-2"
                        onClick={checkAI}
                    >
                        <RefreshCw className="mr-2 h-3 w-3" /> Check Again
                    </Button>
                    {debugLog && (
                        <pre className="mt-2 p-2 bg-black/10 rounded text-[10px] whitespace-pre-wrap font-mono select-all">
                        {debugLog}
                        </pre>
                    )}
                    </div>
                )}

                {/* Scan Mode - Only if AI Ready */}
                {isAIReady && (
                    <div className="space-y-2 pt-2 border-t">
                        <Label>Scan Mode</Label>
                        <RadioGroup
                        value={scanMode}
                        onValueChange={handleScanModeChange}
                        className="flex flex-col space-y-1"
                        >
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="manual" id="mode-manual" />
                            <Label htmlFor="mode-manual" className="font-normal">
                            Manual (Click Button)
                            </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="auto" id="mode-auto" />
                            <Label htmlFor="mode-auto" className="font-normal">
                            Automatic (On Open)
                            </Label>
                        </div>
                        </RadioGroup>
                    </div>
                )}

                {/* Settings - Only if AI Ready */}
                {isAIReady && (
                <div className="pt-2">
                    <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start pl-0 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowSettings(!showSettings)}
                    >
                    <Settings className="mr-2 h-4 w-4" />
                    {showSettings ? 'Hide Settings' : 'Advanced Settings'}
                    </Button>

                    {showSettings && (
                    <div className="mt-3 space-y-3 animate-accordion-down">
                        <div className="space-y-1">
                        <Label htmlFor="prompt">Custom AI Prompt</Label>
                        <Textarea
                            id="prompt"
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="h-48 font-mono text-xs"
                        />
                        <p className="text-[10px] text-muted-foreground">
                            Must include <code>{`{{LINKS}}`}</code> placeholder.
                        </p>
                        </div>

                        <div className="flex gap-2">
                        <Button size="sm" onClick={handleSave} className="flex-1">
                            Save Prompt
                        </Button>
                        <Button size="sm" variant="outline" onClick={handleReset}>
                            <RotateCcw className="h-3 w-3" />
                        </Button>
                        </div>
                        {saveStatus && (
                        <div className="text-xs text-center font-medium text-primary">
                            {saveStatus}
                        </div>
                        )}

                        <div className="flex items-center space-x-2 pt-2 border-t">
                        <Switch
                            id="debug-mode"
                            checked={debugEnabled}
                            onCheckedChange={handleDebugChange}
                        />
                        <Label htmlFor="debug-mode">Enable Debug Logging</Label>
                        </div>

                        <div className="pt-4 text-center space-y-1">
                          <p className="text-[10px] text-muted-foreground">
                            Made with ❤️ in Berlin
                          </p>
                          <a
                            href="https://github.com/nginxdev/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] text-primary hover:underline block font-medium"
                            onClick={(e) => {
                              e.preventDefault();
                              chrome.tabs.create({ url: 'https://github.com/nginxdev/' });
                            }}
                          >
                            nginxdev
                          </a>
                        </div>
                    </div>
                    )}
                </div>
                )}
            </>
          )}

        </CardContent>
      </Card>
    </div>
  );
}

export default App;
