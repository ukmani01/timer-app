


export default function ProfileCard(props){

      let products = [
      
    ];
    return(
        <>
        <h1>{props.name}</h1>
        <h1>{props.skills.map((item,key)=>(
            <ul key={key}>
                <li>{item}</li>
            </ul>
        ))}</h1>
 if(products.length===0?(
<h1>no products available</h1>
 ):(

    {products.map((item)=>(
        <ul key={item.id} >
            <li>{item.name}</li>
                        <li>{item.price}</li>
            <li>{item.name}</li>

        </ul>
    ))}

 ))
        </>
    )
}