import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync} from 'node:fs'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const url='http://127.0.0.1:4173'

function check(){
  const issues=[]
  if(Number(process.versions.node.split('.')[0])<24) issues.push('Use Node.js 24 or newer.')
  for(const path of ['build/three.core.js','build/three.module.js','examples/jsm/controls/OrbitControls.js','examples/jsm/loaders/STLLoader.js']){
    if(!existsSync('node_modules/three/'+path)){
      issues.push('Three.js missing or incomplete. Run npm ci after approving the download from registry.npmjs.org.')
      break
    }
  }
  const cli=spawnSync('.tools/sculta',['--version'],{encoding:'utf8',timeout:3000})
  if(cli.status!==0) issues.push('Cannot run .tools/sculta. Check executable permissions and the platform build. See https://github.com/wrong-nebula/sculta/releases/tag/v0.4.7')
  else if(cli.stdout.trim()!=='sculta 0.4.7') console.warn('Tested with Sculta 0.4.7. Found '+cli.stdout.trim())
  if(!existsSync('models/plate.sculta')) issues.push('Missing models/plate.sculta. Restore your model before launching.')
  if(issues.length) throw Error(issues.join('\n'))
  console.log('Ready: Node '+process.version+', Three.js, '+cli.stdout.trim()+', model present.')
}

async function running(){
  let response
  try {
    response=await fetch(url+'/health',{signal:AbortSignal.timeout(2500),redirect:'manual'})
  } catch(e) {
    if(e.cause?.code==='ECONNREFUSED') return false
    throw Error('Cannot verify the service on port 4173. Check the existing process.')
  }
  const id=createHash('sha256').update(process.cwd()).digest('hex')
  if(!response.ok || await response.text()!=='sculta-gui:'+id)
    throw Error('Port 4173 belongs to another service or checkout. Stop it before launching this copy.')
  return true
}

async function launch(){
  check()
  if(process.argv.includes('--check')) return
  if(await running()) console.log('Reusing this project’s server at '+url)
  else {
    const {server}=await import('./server.js')
    if(!server.listening) await once(server,'listening')
    console.log('Leave this process running. Ctrl+C stops the server.')
  }
  if(process.argv.includes('--no-open')) return
  const opener=process.platform==='darwin'?'open':'xdg-open'
  const result=spawnSync(opener,[url],{timeout:5000})
  if(result.status!==0) console.warn('Open the viewer manually at '+url)
}
launch().catch(e=>{console.error(e.message);process.exitCode=1})
