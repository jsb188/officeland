import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const directory=fileURLToPath(new URL('../preview/',import.meta.url))

export function writePreview(name,content){
  mkdirSync(directory,{recursive:true})
  writeFileSync(resolve(directory,name),content)
}
