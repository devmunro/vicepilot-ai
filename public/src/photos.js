export const PHOTO_BASE='https://gta6.fbritoferreira.com/';
export function photoUrl(id,references){
 const path=references?.[id];return typeof path==='string'&&/^screenshots\/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp)$/.test(path)?new URL(path,PHOTO_BASE).href:null;
}
