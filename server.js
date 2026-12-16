import {createServer} from 'node:http'
import {readFileSync, writeFileSync, renameSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {build} from './engine.js'

const file='models/plate.sculta'
const host='127.0.0.1:4173'
const assets={'/':'public/index.html','/app.js':'public/app.js','/style.css':'public/style.css'}
for(const path of ['build/three.module.js','build/three.core.js','examples/jsm/controls/OrbitControls.js','examples/jsm/loaders/STLLoader.js'])
  assets['/'+path.split('/').pop()]='node_modules/three/'+path
const hash=s=>createHash('sha256').update(s).digest('hex')
let state={}, files={}
function refresh(draft) {
  let source=readFileSync(file,'utf8')
  if(draft) {
    if(hash(source)!==draft.base) throw Error('File changed on disk. Copy your edits before reloading.')
    const built=build(draft.source)
    if(readFileSync(file,'utf8')!==source) throw Error('Concurrent edit. Reload before saving.')
    source=draft.source
    writeFileSync(file+'.tmp',source)
    renameSync(file+'.tmp',file)
    files=built.files
    state={source,id:hash(source),report:built.report}
  } else if(source!==state.source) {
    state={source,id:hash(source)}
    files={}
    try {
      const built=build(source)
      files=built.files
      state.report=built.report
    } catch(e) { state.error=e.message }
  }
  return state
}
export const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  function send(code,data,type='text/plain') {
    res.writeHead(code,{'Content-Type':type})
    res.end(data)
  }
  try {
    if(req.headers.host!==host || (req.headers.origin && req.headers.origin!=='http://'+host)) return send(403,'Forbidden')
    const {pathname,searchParams}=new URL(req.url,'http://'+host)
    if(req.method==='POST' && pathname==='/state' && req.headers['content-type']==='application/json' && req.headers.origin==='http://'+host) {
      let body=''
      req.setEncoding('utf8')
      for await(const chunk of req) {
        body+=chunk
        if(body.length>100000) return send(413,'Source too large')
      }
      return send(200,JSON.stringify(refresh(JSON.parse(body))),'application/json')
    }
    if(req.method!=='GET') return send(405,'Method not allowed')
    if(pathname==='/health') return send(200,'sculta-gui:'+hash(process.cwd()))
    if(pathname==='/state') {
      const current=refresh()
      if(current.id===searchParams.get('id')) return send(204,'')
      return send(200,JSON.stringify(current),'application/json')
    }
    if(['/plate.stl','/plate.3mf'].includes(pathname)) {
      const ext=pathname.slice(-3)
      if(refresh().id!==searchParams.get('id') || !files[ext]) return send(409,'Rebuild required')
      res.setHeader('Content-Disposition','attachment; filename="plate.'+ext+'"')
      return send(200,files[ext],'application/octet-stream')
    }
    if(Object.hasOwn(assets,pathname)) return send(200,readFileSync(assets[pathname]),pathname==='/'?'text/html':pathname.endsWith('.css')?'text/css':'text/javascript')
    send(404,'Missing')
  } catch(e) {send(400,e.message)}
}).listen(4173,'127.0.0.1',()=>console.log('http://'+host))
