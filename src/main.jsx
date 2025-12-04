import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Remove loading screen after app initialization
const removeLoadingScreen = () => {
  const loadingElement = document.getElementById('loading')
  if (loadingElement) {
    loadingElement.style.opacity = '0'
    loadingElement.style.transition = 'opacity 0.5s ease-out'
    setTimeout(() => {
      if (loadingElement.parentNode) {
        loadingElement.remove()
      }
    }, 500)
  }
}

// Immediate debug to check if root exists
const rootElement = document.getElementById('root')
console.log('Root element found:', rootElement)

if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
  console.log('App rendered successfully')
} else {
  console.error('Root element not found!')
}

// Remove loading screen after app is rendered
setTimeout(removeLoadingScreen, 2000)