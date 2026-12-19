let enabled=false
let toast,hideTimer
chrome.runtime.onMessage.addListener(msg=>{
 if(msg.type!=='saved')return
 clearTimeout(hideTimer)
 toast?.remove()
 toast=document.createElement('div')
 toast.style.cssText='all:initial!important;position:fixed!important;bottom:32px!important;left:50%!important;transform:translateX(-50%)!important;z-index:2147483647!important;pointer-events:none!important'
 const root=toast.attachShadow({mode:'closed'})
 const message=document.createElement('div')
 message.setAttribute('role','status')
 message.style.cssText='background:#124e43;color:white;padding:11px 18px;border-radius:14px;box-shadow:0 4px 18px #0003;font:500 14px/1.5 system-ui,sans-serif;max-width:min(75vw,440px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis'
 message.textContent='✓  已保存 · '+msg.file
 root.append(message)
 document.documentElement.append(toast)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  message.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,offset:.07},{opacity:1,offset:.91},{opacity:0}],2600)
 }
 hideTimer=setTimeout(()=>{toast.remove();toast=null},2600)
})
chrome.storage.local.get('alt').then(r=>enabled=!!r.alt)
chrome.storage.onChanged.addListener((r,area)=>{if(area==='local' && r.alt) enabled=!!r.alt.newValue})
document.addEventListener('click',e=>{
 if(!enabled || !e.isTrusted || !e.altKey || e.button!==0 || e.ctrlKey || e.shiftKey || e.metaKey || !chrome.runtime.id) return
 const img=e.composedPath().find(x=>x instanceof HTMLImageElement)
 if(!img?.currentSrc) return
 e.preventDefault()
 e.stopImmediatePropagation()
 chrome.runtime.sendMessage({image:img.currentSrc})
},true)
