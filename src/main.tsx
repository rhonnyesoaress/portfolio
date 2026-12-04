import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { I18nProvider } from './i18n'
import { RoleProvider } from './role'

createRoot(document.getElementById('root')!).render(
  <StrictMode><I18nProvider><RoleProvider><App /></RoleProvider></I18nProvider></StrictMode>,
)
