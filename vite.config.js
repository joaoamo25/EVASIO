import {carros} from './tools/carros.mjs'
// cacheDir próprio: as cópias de trabalho dividem o mesmo node_modules e uma não pode pisar na outra.
export default {server:{strictPort:true},cacheDir:'temp/vite',plugins:[carros()]}
