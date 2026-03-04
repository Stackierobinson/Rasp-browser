#!/bin/bash

# RASP Browser UI Launch Script
# Production-ready modern browser interface

set -e

cd "$(dirname "$0")"

echo "🚀 Starting RASP Browser UI..."

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Set development environment
export NODE_ENV=development

# Launch the browser UI
npm run dev
