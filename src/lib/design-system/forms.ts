export const AVATAR_TYPES=['image/png','image/jpeg','image/webp','image/gif'];
export function avatarError(file:{size:number;type:string},maxBytes=256*1024):string {
  if(!AVATAR_TYPES.includes(file.type))return 'Choose a PNG, JPEG, WebP, or GIF image.';
  if(file.size<=0||file.size>maxBytes)return `Choose a nonempty image up to ${Math.round(maxBytes/1024)} KiB.`;
  return '';
}
export function notificationThreshold(enabled:boolean,value:number|undefined):number|null {
  if(!enabled)return null;
  if(value==null||!Number.isInteger(value)||value<1||value>99)throw new Error('Storage threshold must be an integer from 1–99.');
  return value;
}
