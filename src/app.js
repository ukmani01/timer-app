



function promises(){
    return new Promise((resolve,reject)=>{
        let data=true
        if(data){
            resolve(data)
        }else{
            reject("data is missing")
        }
    })
}
console.log(promises)