export type AccountSettings={
 name:string;photo:string|null;dark:boolean;view:string;sort:string;sidebar:boolean;motion:boolean;accent:string;font:string;fontSize:string;
};
export const defaultSettings=(name:string):AccountSettings=>({name,photo:null,dark:false,view:'list',sort:'recent',sidebar:true,motion:true,accent:'blue',font:'system',fontSize:'normal'});
