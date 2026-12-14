import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Flip } from 'gsap/Flip'
import { SplitText } from 'gsap/SplitText'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { useGSAP } from '@gsap/react'
import './index.css'
import App from './App.tsx'
import { reduceMotion } from './motion'

gsap.registerPlugin(ScrollTrigger, Flip, SplitText, DrawSVGPlugin, useGSAP)

// Keep animations on real time: when frames are slow (a background tab, a busy phone),
// lag smoothing would stretch the intro into minutes and leave the dots hidden.
gsap.ticker.lagSmoothing(0)

// Visitors who ask for less motion get every animation finished instantly.
// Scroll reveals check reduceMotion themselves and don't hide anything in the first place.
if (reduceMotion) gsap.globalTimeline.timeScale(1000)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
