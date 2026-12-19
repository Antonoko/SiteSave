let enabled=false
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
