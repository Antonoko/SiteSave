function notifySaved(origin,file){
 if(!origin?.documentId)return
 // The original document may have closed or navigated during the save.
 chrome.tabs.sendMessage(origin.tabId,{type:'saved',file},{documentId:origin.documentId}).catch(()=>{})
}
const db=new Promise((resolve,reject)=>{
 const r=indexedDB.open('SiteSave',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('sites')
 r.onsuccess=()=>resolve(r.result)
 r.onerror=()=>reject(r.error)
})
async function run(method,...args){
 const base=await db
 return new Promise((resolve,reject)=>{
  const t=base.transaction('sites',method.startsWith('get')?'readonly':'readwrite')
  const req=t.objectStore('sites')[method](...args)
  t.oncomplete=()=>resolve(req.result)
  t.onabort=()=>reject(t.error)
 })
}
function site(url){
 try{const u=new URL(url);if(/^https?:$/.test(u.protocol))return u.hostname}catch{}
 return ''
}
const rw={mode:'readwrite'}
const formats={jpeg:'jpg',png:'png',gif:'gif',webp:'webp',avif:'avif',bmp:'bmp','x-icon':'ico','vnd.microsoft.icon':'ico',apng:'apng',jxl:'jxl',heic:'heic',tiff:'tif'}
async function readImage(src){
 if(!/^(https?:|data:image\/)/i.test(src))throw Error('暂不支持此图片地址，请尝试打开原图后再保存。')
 const res=await fetch(src,{credentials:'omit',signal:AbortSignal.timeout(25000)})
 if(!res.ok)throw Error('图片请求失败（HTTP '+res.status+'），可能需要登录或有防盗链。')
 const blob=await res.blob()
 const ext=formats[blob.type.split(';')[0].split('/')[1]]
 if(!blob.size || !blob.type.startsWith('image/') || typeof ext!=='string')throw Error('未获取到支持的位图，请尝试浏览器原生另存为。')
 let name=site(src)?new URL(src).pathname.split('/').pop():''
 try{name=decodeURIComponent(name)}catch{}
 name=Array.from(name.replace(/\.[a-z0-9]{1,6}$/i,'').replace(/[\\/:*?"<>|\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'_').replace(/^[. ]+|[. ]+$/g,'')).slice(0,75).join('') || 'image'
 if(/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name))name='_'+name
 return {name:name+'.'+ext,blob}
}
async function writeFile(file,blob){
 const stream=await file.createWritable()
 try{await stream.write(blob);await stream.close()}catch(e){await stream.abort().catch(()=>{});throw e}
}
async function archive(dir,{name,blob}){
 return navigator.locks.request('archive',async()=>{
  for(let i=0;i<10000;i++){
   const next=i?name.replace(/(\.[^.]+)$/,' ('+i+')$1'):name
   try{await dir.getFileHandle(next);continue}catch(e){
    if(e.name==='TypeMismatchError')continue
    if(e.name!=='NotFoundError')throw e
   }
   await writeFile(await dir.getFileHandle(next,{create:true}),blob)
   return next
  }
  throw Error('同名文件过多，请换个目录。')
 })
}
