import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import './index.css'
import App from './App.tsx'
import { reduceMotion } from './motion'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// Visitors who ask for less motion get every one-off animation finished instantly; looping ones are skipped.
if (reduceMotion) gsap.globalTimeline.timeScale(1000)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
