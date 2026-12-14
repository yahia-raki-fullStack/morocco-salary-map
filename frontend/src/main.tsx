import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import './index.css'
import App from './App.tsx'
import { reduceMotion } from './motion'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// Keep animations on real time: when frames are slow (a background tab, a busy phone),
// lag smoothing would stretch the 2-second intro into minutes and leave the dots hidden.
gsap.ticker.lagSmoothing(0)

// Visitors who ask for less motion get every one-off animation finished instantly; looping ones are skipped.
if (reduceMotion) gsap.globalTimeline.timeScale(1000)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
