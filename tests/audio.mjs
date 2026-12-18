import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
function pack(id){
 const folder=new URL("../assets/audio/"+id+"/",import.meta.url)
 return [JSON.parse(readFileSync(new URL("manifest.json",folder),"utf8")),folder]
}
test("Silent has no tracks or events",()=>{
 const [m]=pack("silent")
 assert.deepEqual(m.events,{})
 assert.equal(m.tracks.length,0)
})
test("Clean Minimal cues are valid original mono PCM with headroom",()=>{
 const [m,folder]=pack("clean")
 assert.equal(m.tracks.length,0)
 for (const event of ["tap","correct","wrong","streak","countdown","end","best","level","unlock","tick","finalTick","demo"]){
 const bytes=readFileSync(new URL(event==="demo"?m.preview:m.events[event],folder))
 assert.equal(bytes.toString("ascii",0,4),"RIFF")
 assert.equal(bytes.toString("ascii",8,12),"WAVE")
 assert.equal(bytes.readUInt32LE(40),bytes.length-44)
 assert.equal(bytes.readUInt16LE(20),1)
 assert.equal(bytes.readUInt16LE(22),1)
 assert.equal(bytes.readUInt32LE(24),44100)
 assert.equal(bytes.readUInt16LE(34),16)
 let peak=0
 for(let i=44;i<bytes.length;i+=2)peak=Math.max(peak,Math.abs(bytes.readInt16LE(i)))
 assert.ok(peak>1000&&peak<32000)
 assert.ok(Math.abs(bytes.readInt16LE(bytes.length-2))<100)
 }
})
