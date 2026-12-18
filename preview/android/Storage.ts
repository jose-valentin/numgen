export async function share(name,data){if(!Native.shareData(name,data))throw Error()}
export function pick(){return new Promise((resolve,reject)=>{
 window.receiveBackup=()=>{delete window.receiveBackup;const v=Native.take();if(v==="")reject(Error());else resolve(v)}
 Native.pick()
})}
