// conta pulsos por segundo da luz de cena
import {wave} from '../src/viatura.js'
let n=0,up=false;for(let i=0;i<120*20;i++){const v=wave(i/120).on;if(v>.55&&!up){n++;up=true}if(v<.3)up=false}console.log('pulsos por segundo',n/20)
