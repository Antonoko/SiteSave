const $=id=>document.getElementById(id)
const note=s=>$('note').textContent=s
function button(title,fn,parent=$('buttons'),secondary=false){
 const b=document.createElement('button')
 b.textContent=title
 if(secondary)b.className='secondary'
 b.onclick=async()=>{
  const group=[...document.querySelectorAll('button')]
  group.forEach(x=>x.disabled=true)
  try{await fn()}catch(e){
   note(e.name==='AbortError'?'已取消，可重新选择。':e.name==='NotAllowedError'?'没有写入权限，请重新选择可写的文件夹。':'操作失败 · '+e.message)
  }finally{group.forEach(x=>x.disabled=false)}
 }
 parent.append(b)
}
function show(host,dir){
 $('card').hidden=false
 $('domain').textContent=host
 $('folder').textContent=dir?'快速保存到 / '+dir.name:'尚未绑定快速保存目录'
}
async function manage(){
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
 const host=site(tab?.url)
 if(host){
  const dir=await run('get',host)
  show(host,dir)
  note('右键点击图片，在「图集」菜单中选择保存方式。')
  button(dir?'更换本站目录':'绑定本站目录',()=>chrome.tabs.create({url:chrome.runtime.getURL('panel.html?bind='+encodeURIComponent(host))}))
 }else{
  $('heading').textContent='保存偏好'
  note('在普通网页点击扩展图标，即可绑定该站点的目录。')
 }
 $('settings').hidden=false
 $('alt').checked=!!(await chrome.storage.local.get('alt')).alt
 $('alt').onchange=()=>chrome.storage.local.set({alt:$('alt').checked})
 const keys=await run('getAllKeys')
 if(!keys.length)$('list').textContent='还没有绑定目录'
 for(const key of keys){
  const dir=await run('get',key)
  if(!dir)continue
  const row=document.createElement('div'),label=document.createElement('span')
  row.className='row'
  label.textContent=key+'  /  '+dir.name
  row.append(label)
  button('解绑',async()=>{await run('delete',key);location.reload()},row,true)
  $('list').append(row)
 }
}
async function task({host,mode,src,error,origin}){
 const dir=await run('get',host)
 const as=mode==='as'
 $('heading').textContent=as?'图片另存为':mode==='bind'?'绑定本站目录':'保存到本站目录'
 show(host,dir)
 if(as)$('folder').textContent='另存为位置由 Chrome 单独记忆'
 let image
 if(src){
  note('正在读取图片…')
  try{image=await readImage(src)}catch(e){
   note(e.message+' 可尝试 Chrome 自带的「图片另存为」。')
   button('重试',()=>{$('buttons').replaceChildren();return task({host,mode,src,origin})})
   return
  }
 }
 function done(text){
  note(text)
  $('buttons').replaceChildren()
  button('完成',()=>window.close())
  setTimeout(()=>window.close(),1300)
 }
 if(as){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(host))
  const id=Array.from(new Uint8Array(bytes).slice(0,16),b=>b.toString(16).padStart(2,'0')).join('')
  note(image.name+' · 更改保存位置不会改变快速保存目录。')
  button('打开另存为窗口',async()=>{
   const file=await showSaveFilePicker({id,suggestedName:image.name,...(dir?{startIn:dir}:{})})
   await writeFile(file,image.blob)
   done('已保存 · '+file.name)
  })
  return
 }
 note((error?'上次保存失败 · '+error+'。':'')+(image?image.name+' · ':'')+'仅需选择一次目录。授权有效时，后续图片会自动保存，重名自动编号。')
 async function save(target){
  show(host,target)
  const name=image?await archive(target,image):null
  if(name)notifySaved(origin,name)
  await run('put',target,host)
  done(name?'已保存 · '+name:'已绑定 · '+target.name)
 }
 const renew=dir && mode==='quick'
 if(renew)button('授权并保存',async()=>{
  if(await dir.requestPermission(rw)!=='granted')throw new DOMException('','NotAllowedError')
  await save(dir)
 })
 button(renew?'更换目录':image?'选择目录并保存':'选择文件夹',async()=>{
  const target=await showDirectoryPicker({...rw,...(dir?{startIn:dir}:{})})
  await save(target)
 },$('buttons'),renew)
}
async function init(){
 const id=location.hash.slice(1)
 const host=new URLSearchParams(location.search).get('bind')
 if(host)return task({host,mode:'bind'})
 if(!id)return manage()
 const job=(await chrome.storage.session.get(id))[id]
 await chrome.storage.session.remove(id)
 if(!job)return note('本次保存已过期，请重新右键选择图片。')
 return task(job)
}
init().catch(e=>note('加载失败 · '+e.message))
