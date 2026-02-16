# Sneaky Unsubscribe

> A Chrome extension that uses local AI (Gemini Nano) to automatically detect and highlight unsubscribe links in Gmail.

[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue?logo=google-chrome)](https://github.com/nginxdev/sneaky-little-button)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## Features

- **Local AI Processing** - Uses Chrome's built-in Gemini Nano for privacy-focused, on-device analysis
- **Smart Detection** - Intelligently identifies unsubscribe links in email content
- **One-Click Unsubscribe** - Instantly navigate to unsubscribe pages with a single click
- **Auto & Manual Modes** - Choose between automatic scanning or manual trigger
- **Customizable Prompts** - Fine-tune the AI detection with custom prompts
- **Modern UI** - Clean, intuitive popup interface built with React and Tailwind CSS
- **Privacy First** - All processing happens locally on your device

## Screenshots

<img src="assets/plugin-screenshot.png" alt="Extension Popup" width="400"/>

_Extension popup showing AI status and settings_

<img src="assets/email-screenshot.png" alt="Unsubscribe Button" width="600"/>

_Injected unsubscribe button in Gmail_

## Installation

### Prerequisites

- **Chrome 127+** with Gemini Nano enabled
- Enable the following flags in `chrome://flags`:
  - `Optimization Guide On Device` (BypassPerfRequirement)
  - `Prompt API for Gemini Nano`
- Update `Optimization Guide` in `chrome://components`

### Install from Source

1. Clone the repository:

   ```bash
   git clone https://github.com/nginxdev/sneaky-little-button.git
   cd sneaky-little-button
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Build the extension:

   ```bash
   npm run build
   ```

4. Load in Chrome:
   - Open `chrome://extensions`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist` folder

## Usage

### Auto Mode (Default)

1. Open any email in Gmail
2. The extension automatically scans for unsubscribe links
3. Click the red "Unsubscribe" button when detected

### Manual Mode

1. Click the extension icon to open settings
2. Switch to "Manual (Click Button)" mode
3. Click "Scan for Unsubscribe" when viewing an email

### Advanced Settings

- **Custom AI Prompt**: Modify the detection logic
- **Debug Logging**: Enable detailed console logs for troubleshooting

## Development

### Project Structure

```
sneaky-little-button/
├── src/
│   ├── popup/           # React popup UI
│   │   └── App.tsx
│   ├── content/         # Gmail content script
│   │   ├── index.ts     # Main content logic
│   │   └── aiBridge.ts  # AI integration
│   └── shared/
│       └── logger.ts    # Logging utility
├── public/
│   ├── icons/           # Extension icons
│   └── manifest.json    # Extension manifest
├── dist/                # Built extension (generated)
└── vite.config.ts       # Build configuration
```

### Build Commands

```bash
# Development build
npm run build

# Watch mode (auto-rebuild)
npm run dev

# Type checking
npm run type-check
```

### Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS
- **UI Components**: Shadcn UI
- **Build Tool**: Vite
- **AI**: Chrome Prompt API (Gemini Nano)

## How It Works

1. **Injection**: Content script monitors Gmail for opened emails
2. **Extraction**: Collects all links from the email body
3. **AI Analysis**: Sends links to local Gemini Nano for classification
4. **Detection**: AI identifies the unsubscribe link using natural language understanding
5. **Action**: Injects a prominent button for easy access

## Troubleshooting

### AI Model Not Available

- Ensure Chrome version is 127 or higher
- Verify flags are enabled in `chrome://flags`
- Update Optimization Guide in `chrome://components`
- Restart Chrome after making changes

### Button Not Appearing

- Check that you're on `mail.google.com`
- Verify the extension is enabled
- Try switching to Manual mode and clicking "Scan"
- Check console for errors (enable Debug Logging)

## License

MIT License - see [LICENSE](LICENSE) file for details

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Author

Made with ❤️ in Berlin

[nginxdev](https://github.com/nginxdev/)

## Acknowledgments

- Built with Chrome's experimental Prompt API
- UI components from [Shadcn UI](https://ui.shadcn.com/)
- Icons designed with AI assistance
