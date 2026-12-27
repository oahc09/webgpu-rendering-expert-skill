// Pure capability negotiation and generation ownership. No browser types or fake devices required.
export interface RequestPolicy {
  required: string[]; optional: string[]; forbidden: string[];
  limits: Record<string,{value:number; direction:'maximum'|'minimum-alignment'}>;
}
export interface AdapterSnapshot {features: string[]; limits: Record<string,number>}
export function negotiate(adapter:AdapterSnapshot|null, policy:RequestPolicy) {
  if(!adapter)return {status:'NO_ADAPTER'} as const;
  const supported=new Set(adapter.features), prohibited=new Set(policy.forbidden);
  if(policy.required.some(f=>prohibited.has(f)))return {status:'CONTRADICTORY_POLICY'} as const;
  const missing=policy.required.filter(f=>!supported.has(f));
  if(missing.length)return {status:'REQUIRED_FEATURE_UNAVAILABLE',missing} as const;
  for(const [name,need] of Object.entries(policy.limits)){
    const got=adapter.limits[name];
    if(!Number.isSafeInteger(need.value)||need.value<0||!['maximum','minimum-alignment'].includes(need.direction))return {status:'INVALID_POLICY',name} as const;
    if(!Number.isSafeInteger(got)||got<0||(need.direction==='maximum'?got<need.value:got>need.value))
      return {status:'REQUIRED_LIMIT_UNAVAILABLE',name,got,requested:need.value} as const;
  }
  const optional=policy.optional.filter(f=>supported.has(f)&&!prohibited.has(f));
  const skipped=policy.optional.filter(f=>!optional.includes(f));
  return {status:'REQUEST_READY',features:[...new Set([...policy.required,...optional])],skipped} as const;
}
type State='empty'|'preparing'|'active'|'lost'|'destroyed';
export class GenerationSlot<T>{
  private generation=0;private phase:State='empty';private resource:T|undefined;
  begin(){this.resource=undefined;this.phase='preparing';return ++this.generation;}
  install(g:number,resource:T){if(g!==this.generation||this.phase!=='preparing')return false;this.resource=resource;this.phase='active';return true;}
  accept(g:number,fn:(value:T)=>void){if(g!==this.generation||this.phase!=='active')return false;fn(this.resource as T);return true;}
  end(g:number,reason:'lost'|'destroyed'){if(g!==this.generation||!['active','preparing'].includes(this.phase))return false;this.resource=undefined;this.phase=reason;return true;}
  snapshot(){return {generation:this.generation,state:this.phase};}
}
