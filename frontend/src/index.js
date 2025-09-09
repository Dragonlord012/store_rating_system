import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import StoreRatingApp from './app';

// Find the root element in your public/index.html
const rootElement = document.getElementById('root');

// Create a root for the React application
const root = ReactDOM.createRoot(rootElement);

// Render the main App component into the root
root.render(
  <React.StrictMode>
    <StoreRatingApp />
  </React.StrictMode>
);