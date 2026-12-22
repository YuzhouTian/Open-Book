import {build} from 'esbuild'
import {cp} from 'node:fs/promises'
await cp('public','dist',{recursive:true})
for(const name of ['tldts','tldts-core','react','react-dom','scheduler']){
  await cp('node_modules/'+name+'/LICENSE','dist/'+name+'-LICENSE.txt')
}
await build({entryPoints:['src/setup.tsx','src/popup.tsx','src/reader.ts','src/worker.ts','src/backup.tsx','src/progress.tsx'],bundle:true,outdir:'dist', minify:true,legalComments:'eof'})

import {gunzipSync} from 'node:zlib'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const archive=await readFile('data/cedict.txt.gz')
if(createHash('sha256').update(archive).digest('hex')!=='cabe2c2c4272c339fa4235968017d428532429236aec26071226b064940a3ed7')throw Error('Unexpected dictionary snapshot')
await writeFile('dist/cedict.txt',gunzipSync(archive))

