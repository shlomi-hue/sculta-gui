import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from './engine.js'

const source=readFileSync('models/plate.sculta','utf8')
test('current model builds as one closed printable mesh',()=>{
  const {files,report}=build(source)
  const part=Object.values(report.parts)[0]
  assert.equal(part.watertight,true)
  assert.equal(part.non_manifold_edges,0)
  assert.equal(part.components,1)
  assert.equal(files.stl.length,84+50*part.tris)
  assert.equal(files['3mf'].subarray(0,2).toString(),'PK')
})
test('geometry follows scalar edits',()=>{
  for(const width of [20,35]){
    const {report}=build('width = '+width+'\npart = box(width,10,5)')
    assert.deepEqual(report.parts.part.size,[width,10,5])
  }
})
test('invalid, multi-part and non-mm inputs fail',()=>{
  assert.throws(()=>build('broken('),/expected/)
  assert.throws(()=>build('a = box(1,1,1)\nb = box(2,2,2)'),/one named/)
  assert.throws(()=>build('units("cm")\na = box(1,1,1)'),/millimetres/)
})
