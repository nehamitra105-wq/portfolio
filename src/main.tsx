import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { installSmoothWheel } from './site/smoothWheel'

// Every page's wheel scrolling glides instead of stepping.
installSmoothWheel()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
