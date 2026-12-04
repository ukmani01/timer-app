import { useEffect, useState } from "react";

export default function NewApp(props) {
      let [state,setState]=useState(0)

        useEffect(()=>{
            console.log("count is loading ")
        },[state])  
             
    return (
        <>
        <h1>
            NewApp is running + {props.datas.name}
        </h1>
        <h4>{state}</h4>
        <button className="" onClick={()=>setState(state+1)}>click</button>
       
     </>

    );
}