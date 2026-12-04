/** Reference-counted LRU with a bounded queue. Active selections are never evicted. */
export class DetailCache {
 constructor(load,dispose,{capacity=6,concurrency=2}={}){this.load=load;this.dispose=dispose;this.capacity=capacity;this.concurrency=concurrency;this.entries=new Map();this.queue=[];this.running=0;this.clock=0}
 acquire(url){
  let entry=this.entries.get(url);
  if(!entry){
   entry={url,refs:0,touched:++this.clock,value:null,promise:null};
   entry.promise=new Promise((resolve,reject)=>this.queue.push({entry,resolve,reject}));this.entries.set(url,entry);
  }
  entry.refs++;entry.touched=++this.clock;this.pump();
  let released=false;
  return {promise:entry.promise,release:()=>{if(released)return;released=true;entry.refs--;this.trim()}};
 }
 pump(){while(this.running<this.concurrency&&this.queue.length){const job=this.queue.shift();this.running++;Promise.resolve().then(()=>this.load(job.entry.url)).then(value=>{job.entry.value=value;job.resolve(value)},error=>{this.entries.delete(job.entry.url);job.reject(error)}).finally(()=>{this.running--;this.trim();this.pump()})}}
 trim(){for(const entry of [...this.entries.values()].sort((a,b)=>a.touched-b.touched)){if(this.entries.size<=this.capacity)break;if(!entry.refs&&entry.value){this.dispose(entry.value);this.entries.delete(entry.url)}}}
 setCapacity(capacity){this.capacity=capacity;this.trim()}
}
