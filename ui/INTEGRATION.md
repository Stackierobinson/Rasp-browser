# RASP Browser UI Integration Guide

## 🔌 Connecting RASP Backend to the UI

The UI is fully built and ready. Here's how to connect the RASP browser backend:

### Step 1: Update electron/main.js

Add RASP browser import at the top:

```javascript
const { RASPBrowser } = require('../lib/browser');

// Create browser instance
let raspBrowser = null;
let activePage = null;

async function initRASPBrowser() {
  raspBrowser = new RASPBrowser({
    headless: false, // Show browser window
    antiDetection: true,
    captchaSolving: true
  });
  activePage = await raspBrowser.launch();
  return activePage;
}
```

### Step 2: Connect IPC Handlers

Replace the placeholder handlers with real RASP calls:

```javascript
// Initialize browser on app ready
app.whenReady().then(async () => {
  createWindow();
  await initRASPBrowser();
});

// Navigate handler
ipcMain.handle('browser:navigate', async (event, url) => {
  try {
    if (activePage) {
      await raspBrowser.goto(url);
      return { success: true, url };
    }
    return { success: false, error: 'Browser not initialized' };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Back handler
ipcMain.handle('browser:back', async () => {
  try {
    if (activePage) {
      await activePage.goBack();
      return { success: true };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Forward handler
ipcMain.handle('browser:forward', async () => {
  try {
    if (activePage) {
      await activePage.goForward();
      return { success: true };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Reload handler
ipcMain.handle('browser:reload', async () => {
  try {
    if (activePage) {
      await activePage.reload();
      return { success: true };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Get current URL
ipcMain.handle('browser:getUrl', async () => {
  try {
    if (activePage) {
      const url = activePage.url();
      return { success: true, url };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Cleanup on close
app.on('before-quit', async () => {
  if (raspBrowser) {
    await raspBrowser.close();
  }
});
```

### Step 3: Embed Browser View (Optional)

For a fully integrated experience, you can embed the browser view:

```javascript
const { BrowserView } = require('electron');

function createWindow() {
  mainWindow = new BrowserWindow({
    // ... existing config
  });

  // Create browser view for actual web content
  const view = new BrowserView({
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.setBrowserView(view);
  
  // Position below UI chrome (adjust based on your UI height)
  view.setBounds({ 
    x: 0, 
    y: 120, // Top bar + tabs + address bar height
    width: mainWindow.getBounds().width, 
    height: mainWindow.getBounds().height - 120 
  });

  // Auto-resize with window
  mainWindow.on('resize', () => {
    const { width, height } = mainWindow.getBounds();
    view.setBounds({ x: 0, y: 120, width, height: height - 120 });
  });

  // Load your UI
  mainWindow.loadURL('http://localhost:5173');
}
```

### Step 4: Update BrowserView Component

Replace the placeholder content with actual browser embedding:

```jsx
// src/components/BrowserView.jsx
import React, { useEffect } from 'react';

const BrowserView = ({ url }) => {
  useEffect(() => {
    if (url && url !== 'about:blank') {
      window.electronAPI?.browser.navigate(url);
    }
  }, [url]);

  return (
    <div className="w-full h-full bg-dark-800">
      {/* Browser content rendered via BrowserView */}
    </div>
  );
};
```

## 🎨 Customization

### Colors
Edit `tailwind.config.js` to change the color scheme:

```javascript
colors: {
  brand: {
    primary: '#8B5CF6',   // Purple
    secondary: '#EC4899', // Pink
    accent: '#F97316',    // Orange
  }
}
```

### Window Settings
Edit `electron/main.js`:

```javascript
width: 1400,      // Default window width
height: 900,      // Default window height
minWidth: 800,    // Minimum width
minHeight: 600,   // Minimum height
```

### RASP Configuration
Pass options to RASPBrowser:

```javascript
const browser = new RASPBrowser({
  headless: false,
  antiDetection: true,
  captchaSolving: true,
  humanBehavior: true,
  torMode: false,
  fingerprint: 'random'
});
```

## 🚀 Launch Commands

```bash
# Development mode
./launch.sh

# Or manually
npm run dev

# Production build
npm run build
npm start
```

## 📊 Features Checklist

- ✅ Modern glassmorphism UI
- ✅ Smooth Framer Motion animations
- ✅ Multi-tab management
- ✅ Dark/light theme toggle
- ✅ Custom title bar
- ✅ Settings panel
- ✅ Navigation controls
- ✅ Address bar with search
- ⏳ RASP backend integration (ready to connect)
- ⏳ Browser view embedding (optional)

## 🐛 Troubleshooting

**Issue**: Electron window blank
- Solution: Check console for errors, ensure Vite dev server is running

**Issue**: IPC not working
- Solution: Verify preload.js is loaded in BrowserWindow config

**Issue**: RASP browser not launching
- Solution: Check RASP browser installation, verify paths

**Issue**: Styling broken
- Solution: Run `npm run build` to rebuild Tailwind CSS

## 📝 Notes

- The UI runs in the main Electron window
- RASP browser can run in background or as BrowserView
- All IPC handlers are pre-wired and ready to connect
- Theme state persists via React context
- Tab state managed in App.jsx

## 🎉 You're Done!

The UI is production-ready. Just connect the RASP backend and you have a beautiful, modern browser interface! 🚀
