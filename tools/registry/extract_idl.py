"""Extract only the published W3C 'IDL Index' pre block. Offline; never fetches URLs."""
import argparse, hashlib
from html.parser import HTMLParser
from pathlib import Path
class FrozenIDL(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.seen=False; self.active=False; self.done=False; self.text=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if not self.done and a.get('id')=='idl-index': self.seen=True
        if self.seen and not self.done and tag=='pre' and 'idl' in a.get('class','').split():self.active=True
    def handle_endtag(self,tag):
        if self.active and tag=='pre': self.active=False;self.done=True
    def handle_data(self,data):
        if self.active:self.text.append(data)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('html',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    h=FrozenIDL();h.feed(a.html.read_text(encoding='utf-8')); h.close()
    if not h.done or not h.text: raise SystemExit('missing or incomplete IDL index')
    data=''.join(h.text).encode();a.output.write_bytes(data);print(hashlib.sha256(data).hexdigest())
