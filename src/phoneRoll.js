import {addPhoto} from './phonePlan.js';

const DB_NAME='ldn19.phone', STORE='photos';
function openDatabase() {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB_NAME,1);
    let blocked=false;
    request.onupgradeneeded=()=>request.result.createObjectStore(STORE,{keyPath:'id'});
    request.onblocked=()=>{blocked=true;reject(new Error('Photo database busy'));};
    request.onsuccess=()=>blocked?request.result.close():resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
function transaction(db,mode,operation) {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,mode);
    const request=operation(tx.objectStore(STORE));
    tx.oncomplete=()=>resolve(request?.result);
    tx.onerror=tx.onabort=()=>reject(tx.error);
  });
}

export function createPhoneRoll() {
  let photos=[],db=null,alive=true;
  const urls=new Map();
  function urlFor(photo,small=false) {
    if(!alive || !photo || !photos.includes(photo))return null;
    const key=`${photo.id}:${small}`;
    try {
      if(!urls.has(key))urls.set(key,URL.createObjectURL(small?photo.thumb:photo.blob));
      return urls.get(key);
    } catch { return null; }
  }
  function revoke(id) {
    for(const key of [`${id}:true`,`${id}:false`]){
      if(urls.has(key))URL.revokeObjectURL(urls.get(key));
      urls.delete(key);
    }
  }
  function close(){db?.close();db=null;}
  async function load() {
    try {
      db=await openDatabase();
      if(!alive){close();return photos;}
      db.onversionchange=db.onclose=close;
      const stored=await transaction(db,'readonly',store=>store.getAll());
      if(alive)photos=stored.filter(item=>item.blob instanceof Blob && item.thumb instanceof Blob).slice(-24);
    } catch {close();}
    return photos;
  }
  async function persist(operation){
    if(db)try{await transaction(db,'readwrite',operation);}catch{close();}
  }
  async function add(photo) {
    if(!alive)return photos;
    const old=photos;
    photos=addPhoto(photos,photo);
    const removed=old.filter(item=>!photos.includes(item));
    removed.forEach(item=>revoke(item.id));
    await persist(store=>{store.put(photo);removed.forEach(item=>store.delete(item.id));});
    return photos;
  }
  async function remove(id) {
    if(!alive)return;
    photos=photos.filter(photo=>photo.id!==id);revoke(id);
    await persist(store=>store.delete(id));
  }
  function dispose() {
    alive=false;close();
    for(const url of urls.values())URL.revokeObjectURL(url);
    urls.clear();photos=[];
  }
  return {load,add,remove,urlFor,dispose,get persistent(){return !!db;},get photos(){return photos;}};
}
export function canvasBlob(canvas,type='image/jpeg',quality=.87){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    if(blob)resolve(blob);
    else reject(new Error('Could not encode photo'));
  },type,quality));
}
