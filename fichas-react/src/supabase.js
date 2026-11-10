import {createClient} from '@supabase/supabase-js';
export const isData=s=>typeof s==='string'&&s.startsWith('data:');
export const sb=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY);

// Envia a foto (data URL) para o Storage e devolve o link público. Se falhar, devolve a própria data URL (continua funcionando).
export async function uploadPhoto(dataUrl){
  try{
    const {data:{session}}=await sb.auth.getSession();
    const uid=session?.user?.id;if(!uid)return dataUrl;
    const blob=await (await fetch(dataUrl)).blob();
    const path=`${uid}/${crypto.randomUUID()}.jpg`;
    const {error}=await sb.storage.from('fotos').upload(path,blob,{contentType:'image/jpeg',cacheControl:'31536000'});
    if(error)throw error;
    return sb.storage.from('fotos').getPublicUrl(path).data.publicUrl;
  }catch{return dataUrl}
}
