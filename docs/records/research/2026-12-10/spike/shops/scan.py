import sys,re,html
t=open(sys.argv[1],encoding='utf-8',errors='ignore').read()
print('title:',re.findall(r'<title[^>]*>([^<]*)',t)[:1], 'bytes',len(t))
txt=re.sub(r'<script.*?</script>',' ',t,flags=re.S)
txt=re.sub(r'<style.*?</style>',' ',txt,flags=re.S)
txt=html.unescape(re.sub(r'<[^>]+>',' ',txt))
txt=re.sub(r'\s+',' ',txt)
pats=sys.argv[2] if len(sys.argv)>2 else r'google ?maps|google places|places api|foursquare|mapbox|openstreetmap|apple maps|mapkit|here\.com|tomtom|yelp|locationiq|geocod|zenrin|ゼンリン|地図'
seen=0
for m in re.finditer(pats,txt,flags=re.I):
    print('  >',txt[max(0,m.start()-200):m.end()+200]); seen+=1
    if seen>12: break
# also raw html hits (script srcs)
for m in re.finditer(r'(maps\.googleapis\.com|api\.mapbox\.com|mapkit|tile\.openstreetmap|foursquare)',t,flags=re.I):
    print('  raw>',re.sub(r'key=[^&"\']*','key=REDACTED',t[max(0,m.start()-80):m.end()+80]).replace('\n',' ')); seen+=1
    if seen>18: break
