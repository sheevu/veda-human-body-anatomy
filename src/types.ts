export type Row = {name:string;value:string;unit:string;range:string;status?:string;organ?:string|null};
export type Profile = {id:string;name:string;relationship:string;dob:string;bloodGroup:string;notes:string;authorized?:boolean};
export type Report = {id:string;title:string;date:string;lab:string;type:'lab'|'prescription'|'medicine';rows:Row[];text:string;medicines:string;verified:true;fileId?:string|null;createdAt?:string};
export type User = {id:string;name:string;email:string;isGuest?:boolean};
export type ServiceStatus = {storage:string;ocr:string;ai:boolean;medicine:string};
