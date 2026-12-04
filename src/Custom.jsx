import { useState } from "react"



export default function Custom(){
 let [show,setShow]=useState()

 let toggle=()=>{
    setShow(!show)
}
let showValue=()=>{
    setShow(true)
}
   
return {show,showValue,toggle}
}