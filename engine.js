import {spawnSync} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

export function build(source) {
  const dir = mkdtempSync(join(tmpdir(),'sculta-'))
  try {
    const files = {}
    let report
    for (const ext of ['stl','3mf']) {
      const path = join(dir,'part.'+ext)
      const result = spawnSync('.tools/sculta',
        ['eval','--strict','--no-fs','--unit','mm','--profile','print','--critique','--json','--out',path,'-'],
        {input:source,encoding:'utf8',timeout:8000})
      if (result.error) throw result.error
      if (result.status !== 0) {
        let message=result.stderr || result.stdout || 'Evaluation failed'
        try { message=JSON.parse(message).error || message } catch {}
        throw Error(message)
      }
      report = JSON.parse(result.stdout)
      if (!report.ok) throw Error(report.text)
      if (!report.text.includes('unit=mm') || Object.keys(report.parts).length !== 1)
        throw Error('Keep one named output part in millimetres. Prefix temporary parts with _.')
      files[ext] = readFileSync(path)
    }
    return {report,files}
  } finally { rmSync(dir,{recursive:true,force:true}) }
}
