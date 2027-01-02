"""Offline WebGPU developer assistant; each status describes only its named scope."""
import argparse, hashlib, json, re, shutil, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parents[1]
ENTRY = HERE / 'references/00_expert_entry'
RULES = json.loads((ENTRY / 'routing.yaml').read_text(encoding='utf-8'))

def markdown():
    out = ['# Offline routing index', '', 'Always read [' + RULES['rulesDoc'].split('/')[-1] + '](hard_rules.md) first.', '', 'First matching intent wins; retain every matching signal below.', '']
    out += ['- ' + title + ' (' + key + '): ' + ' / '.join(words) for key,title,words in RULES['intents']]
    out += ['','Signals:'] + ['- '+code+': '+' / '.join(words) for code,words in RULES['signals']]
    out += ['', 'Topic guides:'] + ['- ['+t['signal']+' '+t['words'][0]+'](../../'+t['guide']+'): '+' / '.join(t['words']) for t in RULES['topics']]
    return '\n'.join(out)+'\n'

def route(query):
    q=query.casefold()
    matched=[(key,title) for key,title,words in RULES['intents'] if any(w in q for w in words)]
    signals=[code for code,words in RULES['signals'] if any(w in q for w in words)]
    topics=[t for t in RULES['topics'] if any(w in q for w in t['words'])]
    for topic in topics:
        if topic['signal'] not in signals: signals.append(topic['signal'])
    if topics and not matched: matched=[('explain','概念')]
    extra={'guides':[t['guide'] for t in topics]} if topics else {}
    if not matched: return 3, {'status':'NO_MATCH','readFirst':RULES['rulesDoc'],'signals':signals}
    return 0, {'status':'ROUTE_OK','intent':matched[0][0],'also':[k for k,_ in matched[1:]],'signals':signals,'readFirst':RULES['rulesDoc'],**extra}

def verify(directory, candidate, suite, environment):
    path=directory / 'receipt.json'
    if not path.is_file(): return 4,{'status':'INSUFFICIENT_EVIDENCE','error':'receipt.json absent'}
    r=json.loads(path.read_text(encoding='utf-8'))
    errors=[]
    def nonempty(v): return isinstance(v,str) and bool(v.strip())
    if not nonempty(environment): errors.append('expected non-empty environment')
    if not isinstance(r,dict): return 2,{'status':'INVALID_INPUT','error':'receipt object required'}
    for key,value in [('candidate',candidate),('suiteCommit',suite),('environment',environment)]:
        if r.get(key)!=value: errors.append(key+' mismatch')
    for sha in [candidate,suite]:
        if not re.fullmatch('[0-9a-f]{40}',sha): errors.append('expected full Git commit')
    if not nonempty(r.get('runId')) or not nonempty(r.get('scope')): errors.append('runId/scope missing')
    if not isinstance(r.get('cases'),list):return 2,{'status':'INVALID_INPUT','error':'cases must be a list'}
    observed=set(); paths=set()
    for c in r.get('cases',[]):
        ident=c.get('id'); rel=c.get('artifact','')
        if not nonempty(ident) or ident in observed: errors.append('missing or duplicate case id')
        if not nonempty(ident): continue
        observed.add(ident)
        if not nonempty(rel):errors.append('invalid artifact');continue
        p=directory / rel
        if not rel or Path(rel).is_absolute() or '..' in Path(rel).parts or not p.resolve().is_relative_to(directory.resolve()) or not p.is_file():
            errors.append('invalid artifact: '+rel);continue
        if p.resolve() in paths: errors.append('duplicate artifact')
        paths.add(p.resolve())
        if hashlib.sha256(p.read_bytes()).hexdigest()!=c.get('sha256'): errors.append('digest mismatch: '+rel)
        if c.get('environment')!=environment: errors.append('mixed environment: '+str(ident))
    if not observed: errors.append('no cases')
    return (1 if errors else 0),{'status':'FAIL' if errors else 'PASS','scope':'artifact integrity and supplied provenance only','errors':errors,'cases':len(observed)}

def version(name):
    p=shutil.which(name)
    if not p:return None
    try:
        r=subprocess.run([p,'--version'],capture_output=True,text=True,timeout=4)
        return (r.stdout or r.stderr).strip().splitlines()[0] if r.returncode==0 else None
    except (OSError,subprocess.TimeoutExpired,IndexError):return None

def main():
    p=argparse.ArgumentParser(description=__doc__); sub=p.add_subparsers(dest='cmd',required=True)
    for name in ['route','verify','doctor','audit','index']:
        s=sub.add_parser(name);s.add_argument('--json',action='store_true')
        if name=='route': s.add_argument('query')
        if name=='verify':
            s.add_argument('--evidence-dir',type=Path,required=True)
            for k in ['candidate','suite','environment']: s.add_argument('--'+k,required=True)
    a=p.parse_args()
    try:
        if a.cmd=='route': n,data=route(a.query)
        elif a.cmd=='verify': n,data=verify(a.evidence_dir,a.candidate,a.suite,a.environment)
        elif a.cmd=='index':
            if not a.json: print(markdown(),end='');return 0
            n,data=0,RULES
        elif a.cmd=='audit':
            same=markdown()==(ENTRY/'task_routing_rules.md').read_text(encoding='utf-8')
            n,data=int(not same),{'status':'PASS' if same else 'FAIL','scope':'generated route index matches source','version':(HERE/'VERSION').read_text().strip()}
        else:
            deps={k:version(k) for k in ['node','chromium','tint','naga']}
            n=0 if all(deps.values()) else 5
            data={'status':'TOOL_OK' if n==0 else 'ENV_BLOCKED','python':sys.version.split()[0],'tools':deps,'physicalGPU':'NOT_RUN','softwareGPU':'NOT_RUN'}
    except (ValueError,AttributeError,TypeError,KeyError,OSError) as e: n,data=2,{'status':'INVALID_INPUT','error':str(e)}
    print(json.dumps(data,ensure_ascii=False));return n
if __name__=='__main__': raise SystemExit(main())
