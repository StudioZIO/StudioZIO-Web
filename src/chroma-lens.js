export function noteStates(step){return Array.from({length:12},(_,i)=>step<0?false:step<12?i<=step:i>step-12);}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('.chroma-panel').forEach(panel=>{
 const notes=[...panel.querySelectorAll('.lens-note')],button=panel.querySelector('.lens-toggle');
 let step=-1,paused=false,visible=!('IntersectionObserver' in window),timer=0;
 const paint=()=>{const states=reduced.matches?null:noteStates(step);notes.forEach((note,i)=>note.classList.toggle('is-lit',reduced.matches?i===6:states[i]));};
 const syncTimer=()=>{
  const shouldRun=visible&&!reduced.matches&&!paused&&!document.hidden;
  if(shouldRun&&!timer){timer=setInterval(()=>{step=(step+1)%24;paint();},450);}
  else if(!shouldRun&&timer){clearInterval(timer);timer=0;}
 };
 const preference=()=>{button.disabled=reduced.matches;button.setAttribute('aria-label',reduced.matches?'Static illustration · reduced motion':paused?'Resume animation':'Pause animation');button.querySelector('span').textContent=paused?'▶':'Ⅱ';paint();syncTimer();};
 button.addEventListener('click',()=>{paused=!paused;button.setAttribute('aria-pressed',String(paused));preference();});
 reduced.addEventListener('change',preference);
 document.addEventListener('visibilitychange',syncTimer);
 if('IntersectionObserver' in window){new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncTimer();},{rootMargin:'80px 0px'}).observe(panel);}
 preference();
});
