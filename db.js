const DB_NAME = 'la-casa-anglesa-studio-2';
const DB_VERSION = 1;
const KEY = 'current';
function open() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open(DB_NAME,DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('workspace')) request.result.createObjectStore('workspace');
    };
    request.onerror = () => reject(request.error || new Error('No se puede abrir IndexedDB'));
    request.onsuccess = () => resolve(request.result);
    request.onblocked = () => reject(new Error('Cierra otras pestañas abiertas de la aplicación'));
  });
}
function transaction(mode,value) {
  return open().then(db => new Promise((resolve,reject) => {
    const tx = db.transaction('workspace',mode), store = tx.objectStore('workspace');
    const req = mode === 'readonly' ? store.get(KEY) : store.put(value,KEY);
    let result;
    req.onsuccess = () => {result=req.result;};
    tx.oncomplete = () => {db.close(); resolve(result);};
    tx.onabort = () => {db.close(); reject(tx.error || new Error('No se pudo completar la escritura'));};
    tx.onerror = () => { /* onabort reports the failure */ };
  }));
}
export function freshState() {
  return {
    schemaVersion: 2,
    clients:[], jobs:[], sessions:[], reviews:[], payments:[],
    services:[
      {id:'base-single',name:'Single',price:200,sessionLimit:0,revisionLimit:0},
      {id:'base-composition',name:'Composición + Producción',price:400,sessionLimit:0,revisionLimit:0},
      {id:'base-mix',name:'Mezcla',price:75,sessionLimit:0,revisionLimit:0},
      {id:'base-master',name:'Master',price:45,sessionLimit:0,revisionLimit:0}
    ],
    settings:{studioName:'La Casa Anglesa Studio',studioContact:'',conditions:'Aquest pressupost inclou únicament els serveis detallats. Les sessions presencials i les revisions de mescla es limiten a les quantitats indicades. Qualsevol ampliació s’acordarà amb el client.',security:null}
  };
}
export async function loadState(){ return await transaction('readonly') || null; }
export async function saveState(state){ await transaction('readwrite',state); }
