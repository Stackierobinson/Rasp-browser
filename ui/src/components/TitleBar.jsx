import React from 'react';
import { motion } from 'framer-motion';
import { Minimize2, Maximize2, X, Settings, Shield } from 'lucide-react';

const TitleBar = ({ onSettingsClick }) => {
  const handleMinimize = () => window.electronAPI?.window.minimize();
  const handleMaximize = () => window.electronAPI?.window.maximize();
  const handleClose = () => window.electronAPI?.window.close();

  return (
    <div className="h-10 glass-dark flex items-center justify-between px-4 select-none border-b border-white/5">
      <div className="flex items-center gap-3">
        <motion.div
          initial={{ rotate: 0 }}
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="w-6 h-6 rounded-lg bg-gradient-to-br from-red-600 to-red-900 flex items-center justify-center shadow-[0_0_20px_rgba(220,38,38,0.8)]"
        >
          <Shield className="w-4 h-4 text-white" />
        </motion.div>
        <span className="text-sm font-semibold bg-gradient-to-r from-red-500 to-red-600 bg-clip-text text-transparent">
          RASP Browser
        </span>
        <span className="text-xs text-gray-500">v1.0.0</span>
      </div>

      <div className="flex items-center gap-2">
        <motion.button
          whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.1)' }}
          whileTap={{ scale: 0.95 }}
          onClick={onSettingsClick}
          className="p-2 rounded-lg transition-colors"
        >
          <Settings className="w-4 h-4 text-gray-400" />
        </motion.button>
        
        <div className="w-px h-5 bg-white/10 mx-1" />
        
        <motion.button
          whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.1)' }}
          whileTap={{ scale: 0.95 }}
          onClick={handleMinimize}
          className="p-2 rounded-lg transition-colors"
        >
          <Minimize2 className="w-4 h-4 text-gray-400" />
        </motion.button>
        
        <motion.button
          whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.1)' }}
          whileTap={{ scale: 0.95 }}
          onClick={handleMaximize}
          className="p-2 rounded-lg transition-colors"
        >
          <Maximize2 className="w-4 h-4 text-gray-400" />
        </motion.button>
        
        <motion.button
          whileHover={{ scale: 1.1, backgroundColor: 'rgba(239,68,68,0.2)' }}
          whileTap={{ scale: 0.95 }}
          onClick={handleClose}
          className="p-2 rounded-lg transition-colors"
        >
          <X className="w-4 h-4 text-gray-400 hover:text-red-400" />
        </motion.button>
      </div>
    </div>
  );
};

export default TitleBar;
