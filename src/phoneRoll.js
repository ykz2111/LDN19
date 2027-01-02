import {addPhoto} from './phonePlan.js';

const DB_NAME='ldn19.phone', STORE='photos';
function openDatabase() {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB_NAME,1);
    request.onupgradeneeded=()=>request.result.createObjectStore(STORE,{keyPath:'id'});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
function transaction(db,mode,operation) {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,mode);
    operation(tx.objectStore(STORE));
    tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
}
export function createPhoneRoll() {
  let photos=[],db=null,alive=true;
  const urls=new Map();
  const urlFor=(photo,small=false)=>{
    if(!photo)return null;
    const key=`${photo.id}:${small}`;
    if(!urls.has(key))urls.set(key,URL.createObjectURL(small?photo.thumb:photo.blob));
    return urls.get(key);
  };
  const revoke=id=>{for(const key of [`${id}:true`,`${id}:false`]){if(urls.has(key))URL.revokeObjectURL(urls.get(key));urls.delete(key);}};
  async function load() {
    try {
      db=await openDatabase();
      const stored=await new Promise((resolve,reject)=>{
        const request=db.transaction(STORE).objectStore(STORE).getAll();
        request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
      });
      if(!alive)return;
      photos=stored.sort((a,b)=>a.id-b.id).slice(-24);
      return photos;
    } catch {db?.close();db=null;return photos;}
  }
  async function add(photo) {
    const old=photos;
    photos=addPhoto(photos,photo);
    const removed=old.filter(item=>!photos.includes(item));
    removed.forEach(item=>revoke(item.id));
    if(db)try{await transaction(db,'readwrite',store=>{store.put(photo);removed.forEach(item=>store.delete(item.id));});}catch{db.close();db=null;}
    return photos;
  }
  async function remove(id) {
    photos=photos.filter(photo=>photo.id!==id);revoke(id);
    if(db)try{await transaction(db,'readwrite',store=>store.delete(id));}catch{db.close();db=null;}
  }
  function dispose() {alive=false;for(const url of urls.values())URL.revokeObjectURL(url);urls.clear();db?.close();}
  return {load,add,remove,urlFor,dispose,get photos(){return photos;}};
}
export function canvasBlob(canvas,type='image/jpeg',quality=.87){
  return new Promise(resolve=>canvas.toBlob(resolve,type,quality));
}
