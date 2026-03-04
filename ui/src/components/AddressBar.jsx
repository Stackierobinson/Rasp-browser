import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  ArrowRight, 
  RotateCw, 
  Lock, 
  Search,
  Star
} from 'lucide-react';

const AddressBar = ({ url, onNavigate }) => {
  const [inputValue, setInputValue] = useState(url);

  const handleSubmit = (e) => {
    e.preventDefault();
    let finalUrl = inputValue.trim();
    
    if (!finalUrl.match(/^https?:\/\//)) {
      if (finalUrl.includes('.')) {
        finalUrl = 'https://' + finalUrl;
      } else {
        finalUrl = 'https://www.google.com/search?q=' + encodeURIComponent(finalUrl);
      }
    }
    
    onNavigate(finalUrl);
    window.electronAPI?.browser.navigate(finalUrl);
  };

  const handleBack = () => window.electronAPI?.browser.back();
  const handleForward = () => window.electronAPI?.browser.forward();
  const handleReload = () => window.electronAPI?.browser.reload();

  return (
    <div className="h-14 glass-dark flex items-center gap-3 px-4 border-b border-white/5">
      <div className="flex items-center gap-1">
        <NavButton onClick={handleBack}>
          <ArrowLeft className="w-4 h-4" />
        </NavButton>
        <NavButton onClick={handleForward}>
          <ArrowRight className="w-4 h-4" />
        </NavButton>
        <NavButton onClick={handleReload}>
          <RotateCw className="w-4 h-4" />
        </NavButton>
      </div>

      <form onSubmit={handleSubmit} className="flex-1">
        <motion.div
          whileFocus={{ scale: 1.01 }}
          className="relative"
        >
          <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
            <Lock className="w-4 h-4 text-green-400" />
          </div>
          
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search or enter address..."
            className="
              w-full h-11 pl-11 pr-12 rounded-xl
              glass text-white placeholder-gray-500
              focus:outline-none focus:ring-2 focus:ring-purple-500/50
              transition-all text-sm
            "
          />
          
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <NavButton onClick={() => {}}>
              <Star className="w-4 h-4" />
            </NavButton>
          </div>
        </motion.div>
      </form>
    </div>
  );
};

const NavButton = ({ onClick, children }) => (
  <motion.button
    whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.1)' }}
    whileTap={{ scale: 0.9 }}
    onClick={onClick}
    className="p-2.5 rounded-lg transition-colors text-gray-400 hover:text-white"
  >
    {children}
  </motion.button>
);

export default AddressBar;
