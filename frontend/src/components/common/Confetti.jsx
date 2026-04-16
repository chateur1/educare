import { useEffect, useRef } from 'react'

const COLORS = ['#2563EB','#22C55E','#F59E0B','#EF4444','#7C3AED','#EC4899']

export default function Confetti({ trigger = false, count = 40 }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!trigger) return
    const box = ref.current
    if (!box) return
    box.innerHTML = ''

    for (let i = 0; i < count; i++) {
      const p    = document.createElement('div')
      const size = 6 + Math.random() * 8
      p.className = 'confetti-piece'
      p.style.cssText = `
        position:absolute;
        left:${Math.random()*100}%;
        top:-12px;
        width:${size}px;
        height:${size}px;
        background:${COLORS[Math.floor(Math.random()*COLORS.length)]};
        border-radius:${Math.random()>.5?'50%':'2px'};
        animation-delay:${Math.random()*.6}s;
        animation-duration:${1.2+Math.random()*.8}s;
        pointer-events:none;
      `
      box.appendChild(p)
    }

    const t = setTimeout(() => { if (box) box.innerHTML = '' }, 3000)
    return () => clearTimeout(t)
  }, [trigger, count])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        borderRadius: 'inherit',
        pointerEvents: 'none',
      }}
    />
  )
}
