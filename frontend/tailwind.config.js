/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html','./src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { ink:'#070b14', panel:'#0d1424', panel2:'#111a2e', line:'rgba(148,163,184,.14)', accent:'#22d3ee', violet2:'#a78bfa' },
    fontFamily: { sans:['Inter','ui-sans-system','system-ui','sans-serif'], mono:['JetBrains Mono','ui-monospace','monospace'] },
    boxShadow: { glow:'0 0 40px rgba(34,211,238,.12)', card:'0 12px 40px rgba(0,0,0,.35)' }
  }},
  plugins: [],
}
