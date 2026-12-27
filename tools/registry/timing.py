"""Guard the labels of measurements, not the honesty or accuracy of their origin."""
import argparse,json,math
p=argparse.ArgumentParser();p.add_argument('--observation',required=True,choices=['cpu-submit','cpu-until-queue-done','gpu-timestamp-query']);p.add_argument('--claim',required=True,choices=['cpu-submit-ms','queue-wait-host-ms','gpu-pass-ms']);p.add_argument('--ms',required=True,type=float);a=p.parse_args()
pair={'cpu-submit':'cpu-submit-ms','cpu-until-queue-done':'queue-wait-host-ms','gpu-timestamp-query':'gpu-pass-ms'}
ok=math.isfinite(a.ms) and a.ms>=0 and pair[a.observation]==a.claim
print(json.dumps({'status':'PASS' if ok else 'FAIL','scope':'measurement label only','actual':a.observation,'claim':a.claim,'value':a.ms}));raise SystemExit(0 if ok else 1)
