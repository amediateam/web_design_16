import {useState,useEffect} from 'react';
export function useDisclosure(){
 const [open,setOpen]=useState(false);
 useEffect(()=>{const close=e=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[]);
 return {open,toggle:()=>setOpen(v=>!v),close:()=>setOpen(false)};
}
