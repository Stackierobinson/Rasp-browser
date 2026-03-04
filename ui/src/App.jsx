import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import TitleBar from './components/TitleBar';
import AddressBar from './components/AddressBar';
import TabBar from './components/TabBar';
import BrowserView from './components/BrowserView';
import SettingsPanel from './components/SettingsPanel';
import { ThemeProvider } from './hooks/useTheme';

function App() {
  const [tabs, setTabs] = useState([
    { id: 1, title: 'New Tab', url: 'about:blank', active: true }
  ]);
  const [showSettings, setShowSettings] = useState(false);

  const activeTab = tabs.find(t => t.active) || tabs[0];

  const handleNavigate = (url) => {
    setTabs(tabs.map(tab => 
      tab.active ? { ...tab, url, title: url } : tab
    ));
  };

  const handleNewTab = () => {
    const newTab = {
      id: Date.now(),
      title: 'New Tab',
      url: 'about:blank',
      active: false
    };
    setTabs([...tabs, newTab]);
  };

  const handleCloseTab = (id) => {
    if (tabs.length === 1) return;
    const newTabs = tabs.filter(t => t.id !== id);
    if (tabs.find(t => t.id === id)?.active && newTabs.length > 0) {
      newTabs[0].active = true;
    }
    setTabs(newTabs);
  };

  const handleSelectTab = (id) => {
    setTabs(tabs.map(tab => ({ ...tab, active: tab.id === id })));
  };

  return (
    <ThemeProvider>
      <div className="h-screen flex flex-col overflow-hidden bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900">
        <TitleBar onSettingsClick={() => setShowSettings(!showSettings)} />
        
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex-shrink-0"
        >
          <TabBar
            tabs={tabs}
            onNewTab={handleNewTab}
            onCloseTab={handleCloseTab}
            onSelectTab={handleSelectTab}
          />
          <AddressBar 
            url={activeTab?.url || ''}
            onNavigate={handleNavigate}
          />
        </motion.div>

        <div className="flex-1 relative">
          <BrowserView url={activeTab?.url || ''} />
          
          <AnimatePresence>
            {showSettings && (
              <SettingsPanel onClose={() => setShowSettings(false)} />
            )}
          </AnimatePresence>
        </div>
      </div>
    </ThemeProvider>
  );
}

export default App;
