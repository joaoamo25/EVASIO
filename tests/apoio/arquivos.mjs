import * as fs from 'node:fs/promises'
import {doPacote} from './arquivos-sync.mjs'
export * from 'node:fs/promises'
export async function readFile(onde,...resto){
  try{return await fs.readFile(onde,...resto)}
  catch(e){const dado=e.code==='ENOENT'&&doPacote(onde);if(!dado)throw e;return dado}
}
export default {...fs,readFile}
