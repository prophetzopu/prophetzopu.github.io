import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
const rootEl = document.getElementById('root');
if (!rootEl) {
    throw new Error('Root element #root not found');
}
createRoot(rootEl).render(React.createElement(React.StrictMode, null,
    React.createElement(App, null)));
