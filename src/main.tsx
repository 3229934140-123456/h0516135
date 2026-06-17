import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { useAppStore } from './store'

function AppInitializer() {
  const init = useAppStore(state => state.init)
  
  useEffect(() => {
    init()
  }, [init])
  
  return <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppInitializer />
  </StrictMode>,
)
