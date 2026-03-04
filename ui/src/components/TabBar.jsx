import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Globe } from 'lucide-react';

const TabBar = ({ tabs, onNewTab, onCloseTab, onSelectTab }) => {
  return (
    <div className="h-12 glass-dark flex items-center gap-1 px-2 overflow-x-auto border-b border-white/5">
      <AnimatePresence mode="popLayout">
        {tabs.map((tab) => (
          <motion.div
            key={tab.id}
            layout
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className={`
              flex items-center gap-2 px-4 h-9 rounded-lg min-w-[180px] max-w-[240px] group
              transition-all cursor-pointer
              ${tab.active 
                ? 'glass text-white' 
                : 'hover:bg-white/5 text-gray-400 hover:text-gray-200'
              }
            `}
            onClick={() => onSelectTab(tab.id)}
          >
            <Globe className="w-4 h-4 flex-shrink-0" />
            <span className="text-sm truncate flex-1">{tab.title}</span>
            <motion.button
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                onCloseTab(tab.id);
              }}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white/10 rounded"
            >
              <X className="w-3 h-3" />
            </motion.button>
          </motion.div>
        ))}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.1)' }}
        whileTap={{ scale: 0.9 }}
        onClick={onNewTab}
        className="p-2 rounded-lg ml-2"
      >
        <Plus className="w-4 h-4 text-gray-400" />
      </motion.button>
    </div>
  );
};

export default TabBar;
