importScripts('common.js')
chrome.runtime.onInstalled.addListener(()=>{
 chrome.contextMenus.removeAll(()=>{
  for(const [id,title] of Object.entries({quick:'保存到本站目录',as:'图片另存为…（按站点记忆）',change:'更换本站目录并保存…'}))
   chrome.contextMenus.create({id,title,contexts:['image'],documentUrlPatterns:['http://*/*','https://*/*']})
 })
})
chrome.contextMenus.onClicked.addListener((i,t)=>start(t,i.srcUrl,i.menuItemId))
chrome.runtime.onMessage.addListener((msg,s,respond)=>{
 if(s.tab && typeof msg.image==='string'){
  start(s.tab,msg.image,'quick',{tabId:s.tab.id,documentId:s.documentId})
   .then(()=>respond(true),()=>respond(false))
  return true
 }
})
async function start(tab,src,mode,origin){
 const host=site(tab.url)
 if(!host || !src)return
 let error=''
 if(mode==='quick'){
  try{
   const dir=await run('get',host)
   if(dir && await dir.queryPermission(rw)==='granted'){
    const file=await archive(dir,await readImage(src))
    notifySaved(origin,file)
    await chrome.action.setTitle({tabId:tab.id,title:'已保存到 '+dir.name+' / '+file}).catch(()=>{})
    await chrome.action.setBadgeText({tabId:tab.id,text:'✓'}).catch(()=>{})
    setTimeout(()=>chrome.action.setBadgeText({tabId:tab.id,text:''}).catch(()=>{}),2200)
    return
   }
  }catch(e){error=e.message}
 }
 const id=crypto.randomUUID()
 await chrome.storage.session.set({[id]:{host,mode,src,error,origin,time:Date.now()}})
 await chrome.windows.create({url:chrome.runtime.getURL('panel.html#'+id),type:'popup',width:480,height:465})
}
