import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Zap, Eye } from 'lucide-react';

const BrowserView = ({ url }) => {
  return (
    <div className="w-full h-full flex items-center justify-center bg-dark-800 rounded-lg m-2">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-center space-y-6 max-w-md"
      >
        <motion.div
          animate={{ 
            rotate: [0, 360],
            scale: [1, 1.1, 1]
          }}
          transition={{ 
            rotate: { duration: 20, repeat: Infinity, ease: "linear" },
            scale: { duration: 2, repeat: Infinity }
          }}
          className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500 flex items-center justify-center shadow-2xl shadow-purple-500/50"
        >
          <Shield className="w-12 h-12 text-white" />
        </motion.div>

        <div className="space-y-2">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
            RASP Browser
          </h2>
          <p className="text-gray-400 text-sm">
            Anti-Detection • CAPTCHA Solving • Human-Like Behavior
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-8">
          <Feature icon={<Shield />} label="Undetectable" />
          <Feature icon={<Zap />} label="Fast" />
          <Feature icon={<Eye />} label="Private" />
        </div>

        <div className="glass rounded-lg p-4 mt-8">
          <p className="text-xs text-gray-400 text-left">
            <span className="text-purple-400 font-semibold">Current URL:</span><br/>
            {url || 'about:blank'}
          </p>
        </div>

        <p className="text-xs text-gray-500 mt-4">
          Browser integration ready • Powered by Patchright
        </p>
      </motion.div>
    </div>
  );
};

const Feature = ({ icon, label }) => (
  <motion.div
    whileHover={{ scale: 1.05, y: -5 }}
    className="glass rounded-lg p-4 text-center"
  >
    <div className="text-purple-400 mb-2 flex justify-center">
      {icon}
    </div>
    <p className="text-xs text-gray-300">{label}</p>
  </motion.div>
);

export default BrowserView;
