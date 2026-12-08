import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Strokle from './Strokle'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Strokle />
  </StrictMode>,
)
