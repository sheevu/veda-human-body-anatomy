import {createClient} from '@supabase/supabase-js';
import type {User,Profile,Report,ServiceStatus} from './types';
const url=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_ANON_KEY;
export const cloud=Boolean(url&&key);
export const supabase=cloud?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:true}}):null;
async function request<T>(path:string,method='GET',body?:unknown):Promise<T>{
 const session=supabase?(await supabase.auth.getSession()).data.session:null;
 const response=await fetch('/api'+path,{method,credentials:'same-origin',headers:{...(body instanceof FormData?{}:{'Content-Type':'application/json'}),...(session?{Authorization:'Bearer '+session.access_token}:{})},body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body)});
 if(!response.ok){const data=await response.json().catch(()=>({}));throw Error(data.error||`Request failed (${response.status})`)}
 return response.json();
}
function checked<T extends {error:unknown;data?:unknown}>(r:T):T & {data:NonNullable<T['data']>}{if(r.error)throw r.error;return r as T & {data:NonNullable<T['data']>}}
export const api={
 status:()=>request<ServiceStatus>('/status'),
 async me():Promise<User>{if(!supabase)return request<User>('/me');const {data}=checked(await supabase.auth.getUser());if(!data.user)throw Error('Sign in');const isGuest=Boolean(data.user.is_anonymous||data.user.user_metadata?.is_anonymous);return {id:data.user.id,email:data.user.email||(isGuest?'guest@vedashield.local':''),name:data.user.user_metadata?.name||(isGuest?'Guest':'You'),isGuest}},
 async auth(register:boolean,email:string,password:string,name:string){
  if(!supabase)return request<User>('/auth/'+(register?'register':'login'),'POST',{email,password,name});
  if(register){const {data}=checked(await supabase.auth.signUp({email,password,options:{data:{name}}}));if(!data.session)throw Error('Check your email to confirm your account, then sign in.');}
  else checked(await supabase.auth.signInWithPassword({email,password}));
  const user=await this.me();const profiles=await this.profiles();if(!profiles.length)await this.saveProfile({name:user.name,relationship:'Self',dob:'',bloodGroup:'',notes:'',authorized:true});return user;
 },
 async guest(name='Guest'):Promise<User>{
  if(!supabase)return request<User>('/auth/guest','POST',{name});
  try{
    const {data}=checked(await supabase.auth.signInAnonymously({options:{data:{name,is_anonymous:true}}}));
    if(!data.user)throw Error('Guest sign-in failed');
    const user:User={id:data.user.id,email:data.user.email||'guest@vedashield.local',name:data.user.user_metadata?.name||name,isGuest:true};
    const profiles=await this.profiles();
    if(!profiles.length)await this.saveProfile({name:user.name,relationship:'Self',dob:'',bloodGroup:'',notes:'',authorized:true});
    return user;
  }catch(e){
    throw Error((e as Error).message||'Guest sign-in is not available.');
  }
 },
 async logout(){if(supabase)checked(await supabase.auth.signOut());else await request('/auth/logout','POST');},
 async profiles():Promise<Profile[]>{if(!supabase)return request('/profiles');return checked(await supabase.from('profiles').select('*').order('created_at')).data.map(x=>({id:x.id,...x.payload}));},
 async saveProfile(p:Omit<Profile,'id'>,id?:string):Promise<Profile>{if(!supabase)return request('/profiles'+(id?'/'+id:''),id?'PUT':'POST',p);const user=await this.me();const q=id?supabase.from('profiles').update({payload:p}).eq('id',id):supabase.from('profiles').insert({owner_id:user.id,payload:p});const {data}=checked(await q.select().single());return {id:data.id,...data.payload};},
 async deleteProfile(id:string){if(!supabase)return request('/profiles/'+id,'DELETE');const profiles=await this.profiles();if(profiles.length<2)throw Error('Keep at least one profile');const files=checked(await supabase.from('report_files').select('path').eq('profile_id',id)).data;if(files.length)checked(await supabase.storage.from('health-records').remove(files.map(x=>x.path)));checked(await supabase.from('profiles').delete().eq('id',id));},
 async reports(id:string):Promise<Report[]>{if(!supabase)return request(`/profiles/${id}/reports`);return checked(await supabase.from('reports').select('*').eq('profile_id',id).order('created_at',{ascending:false})).data.map(x=>({id:x.id,...x.payload}));},
 async saveReport(profileId:string,r:Omit<Report,'id'>):Promise<Report>{if(!supabase)return request(`/profiles/${profileId}/reports`,'POST',r);return request(`/profiles/${profileId}/reports`,'POST',r);},
 async deleteReport(id:string){return request('/reports/'+id,'DELETE');},
 async upload(profileId:string,file:File):Promise<{id:string}>{const form=new FormData();form.append('file',file);return request(`/profiles/${profileId}/files`,'POST',form);},
 extract:(profileId:string,fileId:string)=>request<{text:string;rows:Report['rows'];medicines:string}>(`/profiles/${profileId}/extract`,'POST',{fileId,consent:true}),
 medicines:(q:string)=>request<{source:string;results:Array<{id:string;name:string;generic:string;uses:string;warnings:string;source:string}>}>('/medicines?q='+encodeURIComponent(q)),
 async download(fileId:string){if(!supabase){window.open('/api/files/'+fileId,'_blank','noopener');return;}const {data}=checked(await supabase.from('report_files').select('path').eq('id',fileId).single());const r=checked(await supabase.storage.from('health-records').download(data.path));downloadBlob(r.data,data.path.split('/').pop()||'report');},
 async export(){const profiles=await this.profiles();return {exportedAt:new Date().toISOString(),profiles:await Promise.all(profiles.map(async p=>({...p,reports:await this.reports(p.id)})))};}
};
export function downloadBlob(blob:Blob,name:string){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
