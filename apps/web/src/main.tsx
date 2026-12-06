import { createBrowserRunner } from '@clg/runner/browser';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { exposeDebugHandle } from './debug-handle.ts';
import './styles/tokens.css';
import './styles/fonts.css';
import './styles/base.css';
import './styles/frames.css';

// Temporary entry (Task 3): one runner for the page, created outside React so StrictMode cannot
// create a second one. Its workers start on the first request.
const runner = createBrowserRunner();
exposeDebugHandle({ runner });

const root = document.getElementById('root');
if (root === null) throw new Error('index.html has no #root element');

createRoot(root).render(
  <StrictMode>
    <h1>C활자공방</h1>
  </StrictMode>,
);
