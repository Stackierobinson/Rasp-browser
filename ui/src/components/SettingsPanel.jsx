import React from 'react';
import { motion } from 'framer-motion';
import { X, Moon, Sun, Shield, Zap, Eye, Globe } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

const SettingsPanel = ({ onClose }) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="w-[600px] max-h-[80vh] glass rounded-2xl p-6 overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            Settings
          </h2>
          <motion.button
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </motion.button>
        </div>

        <div className="space-y-6">
          {/* Theme Toggle */}
          <SettingSection title="Appearance" icon={<Sun />}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-300">Theme</span>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={toggleTheme}
                className="relative w-14 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 p-1"
              >
                <motion.div
                  animate={{ x: theme === 'dark' ? 0 : 24 }}
                  className="w-6 h-6 rounded-full bg-white shadow-lg flex items-center justify-center"
                >
                  {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                </motion.div>
              </motion.button>
            </div>
          </SettingSection>

          {/* RASP Features */}
          <SettingSection title="RASP Features" icon={<Shield />}>
            <ToggleSetting 
              label="Anti-Detection Mode"
              description="Use stealth techniques to avoid bot detection"
              enabled={true}
            />
            <ToggleSetting 
              label="CAPTCHA Solving"
              description="Automatically solve CAPTCHAs when encountered"
              enabled={true}
            />
            <ToggleSetting 
              label="Human Behavior Simulation"
              description="Add realistic delays and mouse movements"
              enabled={true}
            />
          </SettingSection>

          {/* Privacy */}
          <SettingSection title="Privacy" icon={<Eye />}>
            <ToggleSetting 
              label="Tor Mode"
              description="Route traffic through Tor network"
              enabled={false}
            />
            <ToggleSetting 
              label="Clear Cookies on Exit"
              description="Remove all cookies when closing browser"
              enabled={false}
            />
          </SettingSection>

          {/* Performance */}
          <SettingSection title="Performance" icon={<Zap />}>
            <ToggleSetting 
              label="Hardware Acceleration"
              description="Use GPU for better performance"
              enabled={true}
            />
            <ToggleSetting 
              label="Prefetch Resources"
              description="Load pages faster by prefetching resources"
              enabled={true}
            />
          </SettingSection>
        </div>

        <div className="mt-8 pt-6 border-t border-white/10">
          <p className="text-xs text-gray-500 text-center">
            RASP Browser v1.0.0 • Built with Electron + React
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};

const SettingSection = ({ title, icon, children }) => (
  <div className="space-y-3">
    <div className="flex items-center gap-2 text-purple-400">
      {icon}
      <h3 className="font-semibold">{title}</h3>
    </div>
    <div className="space-y-3 pl-7">
      {children}
    </div>
  </div>
);

const ToggleSetting = ({ label, description, enabled }) => {
  const [isEnabled, setIsEnabled] = React.useState(enabled);

  return (
    <div className="flex items-start justify-between py-2">
      <div className="flex-1">
        <p className="text-sm text-gray-200">{label}</p>
        <p className="text-xs text-gray-500 mt-0.5">{description}</p>
      </div>
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsEnabled(!isEnabled)}
        className={`
          relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ml-4
          ${isEnabled ? 'bg-gradient-to-r from-purple-500 to-pink-500' : 'bg-gray-700'}
        `}
      >
        <motion.div
          animate={{ x: isEnabled ? 20 : 2 }}
          className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-lg"
        />
      </motion.button>
    </div>
  );
};

export default SettingsPanel;
