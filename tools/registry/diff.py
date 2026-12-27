"""Compare two generated top-level indices; this does not infer semantic compatibility."""
import argparse,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('old',type=Path);p.add_argument('new',type=Path);a=p.parse_args()
before=json.loads(a.old.read_text())['declarations'];after=json.loads(a.new.read_text())['declarations']
added=sorted(after.keys()-before.keys());removed=sorted(before.keys()-after.keys())
changed=sorted(k for k in before.keys()&after.keys() if before[k]!=after[k])
print(json.dumps({'status':'REVIEW_REQUIRED' if added or removed or changed else 'UNCHANGED','added':added,'removed':removed,'changed':changed}))
