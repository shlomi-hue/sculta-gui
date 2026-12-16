import * as T from 'three'
import {OrbitControls} from './OrbitControls.js'
import {STLLoader} from './STLLoader.js'
const $=id=>document.getElementById(id)
const view=$('viewport'), src=$('source'), fields=$('fields')
const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.01,100000)
camera.up.set(0,0,1)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
view.append(renderer.domElement)
const orbit=new OrbitControls(camera,renderer.domElement)
const material=new T.MeshStandardMaterial({color:0x358887,roughness:.56,side:T.DoubleSide})
scene.add(new T.AmbientLight(0xffffff,1.25))
for(const [x,y,z,i] of [[-3,-4,7,2.5],[2,4,3,1.5],[1,0,-2,.55]]) {
  const light=new T.DirectionalLight(0xffffff,i)
  light.position.set(x,y,z)
  scene.add(light)
}
let mesh,span=100,state,busy=false,dirty=false,online=false
function draw(){renderer.render(scene,camera)}
orbit.addEventListener('change',draw)
function resize(){
  const w=view.clientWidth,h=view.clientHeight
  renderer.setSize(w,h)
  const scale=span*.68/Math.min(w,h)
  Object.assign(camera,{left:-w*scale,right:w*scale,top:h*scale,bottom:-h*scale})
  camera.updateProjectionMatrix()
  draw()
}
new ResizeObserver(resize).observe(view)
function orient(name){
  const direction={Iso:[.8,-1.3,1.1],Top:[0,-.00001,1],Front:[0,-1,0],Right:[1,0,0]}[name]
  camera.position.set(...direction).multiplyScalar(span*2)
  camera.zoom=1
  orbit.target.set(0,0,0)
  orbit.update()
  resize()
  for(const b of document.querySelectorAll('#views button:not(#wire)')) b.classList.toggle('selected',b.textContent===name)
}
orbit.addEventListener('start',()=>document.querySelector('#views .selected:not(#wire)')?.classList.remove('selected'))
$('views').onclick=e=>{
  if(e.target.tagName!=='BUTTON') return
  if(e.target.id==='wire'){
    material.wireframe=e.target.classList.toggle('selected')
    draw()
  }else orient(e.target.textContent)
}
function display(data){
  const geo=new STLLoader().parse(data)
  geo.center()
  geo.computeBoundingSphere()
  const next=geo.boundingSphere.radius*2
  const fit=!mesh || next/span>1.6 || next/span<.6
  mesh?.geometry.dispose()
  if(mesh) scene.remove(mesh)
  mesh=new T.Mesh(geo,material)
  scene.add(mesh)
  span=next
  if(fit) orient('Iso')
  else resize()
}
function controls(){
  fields.replaceChildren()
  src.value.split('\n').forEach((line,i)=>{
    const m=line.match(/^(\s*([a-zA-Z_]\w*)\s*=\s*)(-?\d+(?:\.\d+)?)(\s*(?:#.*)?)$/)
    if(!m)return
    const label=document.createElement('label'), input=document.createElement('input')
    label.textContent=m[2][0].toUpperCase()+m[2].slice(1).replaceAll('_',' ')
    input.type='number'
    input.step='any'
    input.value=m[3]
    input.oninput=()=>{
      const lines=src.value.split('\n')
      lines[i]=m[1]+input.value+m[4]
      src.value=lines.join('\n')
      edit()
    }
    label.append(input)
    fields.append(label)
  })
  if(!fields.children.length) fields.textContent='Add numeric assignments in Source to expose parameters.'
}
function tab(code){
  src.hidden=!code
  fields.hidden=code
  $('code').classList.toggle('selected',code)
  $('params').classList.toggle('selected',!code)
  if(!code)controls()
}
$('code').onclick=()=>tab(true)
$('params').onclick=()=>tab(false)
function buttons(){
  $('save').disabled=!dirty || busySaving || !state
  for(const [id,ext] of [['mf','3mf'],['stl','stl']]){
    if(online && !dirty && state?.report) $(id).href='/plate.'+ext+'?id='+state.id
    else $(id).removeAttribute('href')
  }
}
function error(msg=''){
  $('error').hidden=!msg
  $('error').textContent=msg
}
function edit(){
  dirty=true
  $('status').textContent='Unapplied edits'
  buttons()
}
src.oninput=edit
function log(title,body){
  const row=document.createElement('details'), summary=document.createElement('summary'), time=document.createElement('time'), pre=document.createElement('pre')
  time.textContent=new Date().toLocaleTimeString()
  summary.append(time,title)
  pre.textContent=body
  row.append(summary,pre)
  $('log').prepend(row)
  if($('log').childElementCount>40)$('log').lastChild.remove()
}
let busySaving=false
async function sync(mode='poll'){
  if(busy){
    if(mode!=='poll' && !busySaving)setTimeout(()=>sync(mode),100)
    return
  }
  busy=true
  busySaving=mode==='save'
  if(busySaving){src.readOnly=true; fields.inert=true; buttons()}
  try{
    const response=await fetch('/state?id='+(mode==='reload'||!online?'':state?.id||''),busySaving?
      {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({base:state.id,source:src.value})}:{})
    if(!response.ok)throw Error(await response.text())
    if(response.status===204) return
    const next=await response.json()
    if(dirty && mode==='poll' && next.id===state?.id)return
    if(dirty && mode==='poll'){
      error('File changed on disk. Copy your draft, then Reload to see the new version.')
      return
    }
    const part=next.report && Object.values(next.report.parts)[0]
    if(part){
      const file=await fetch('/plate.stl?id='+next.id)
      if(!file.ok)throw Error(await file.text())
      if(dirty && mode==='poll')return
      display(await file.arrayBuffer())
    }
    const before=state?.source.split('\n')||[], after=next.source.split('\n')
    const changes=Array.from({length:Math.max(before.length,after.length)},(_,i)=>
      before[i]===after[i]?'':[before[i]!=null?'- '+before[i]:'',after[i]!=null?'+ '+after[i]:''].filter(Boolean).join('\n')).filter(Boolean)
    const origin=busySaving?'GUI edit':state?'File update':'Opened plate.sculta'
    const result=part?(part.watertight?'Watertight':'Open mesh')+' · '+part.tris.toLocaleString()+' triangles':'Build failed'
    log(origin+'  ·  '+result,[changes.join('\n'),next.error||next.report.text,JSON.stringify(next.report?.lint,null,2)].join('\n\n'))
    state=next
    online=true
    dirty=false
    src.value=next.source
    controls()
    const warnings=next.report?.warnings||[]
    if(next.report?.lint?.clean===false)warnings.push('Print checks flagged issues. Expand the build for details.')
    error(next.error||warnings.join('\n'))
    $('status').textContent=part?'●  '+result.split(' ·')[0]:'Build failed'
    $('stats').textContent=part?part.size.map(v=>+v.toFixed(3)).join(' × ')+' mm　 /　 '+(part.volume/1000).toFixed(2)+' cm³':mesh?'Last successful build':'No preview'
  }catch(e){
    if(!busySaving)online=false
    error(e.message)
    $('status').textContent=busySaving?'Edit rejected':'Preview unavailable'
    if(busySaving)log('Edit rejected',e.message)
  }finally{
    busy=busySaving=false
    src.readOnly=false
    fields.inert=false
    buttons()
  }
}
$('reset').onclick=()=>sync('reload')
$('save').onclick=()=>sync('save')
setInterval(()=>sync(),850)
sync()
