import { useState } from "react";



export default  function Toggle(){
    let [show,setShow]=useState(false)


    return(
        <>
        <h1>wirte</h1>
        <form>
            <input
            defaultValue="type somthing"
            type={show?"text":"password"} / >
         

            <button type="button"
            onClick={()=>setShow(!show)}>
                {show?"hide":"show"}
            </button>
        </form>
       </>
    )
}