#!/usr/bin/env python3
import argparse,collections,datetime,gzip,json,pathlib,zipfile,urllib.request,base64
parser=argparse.ArgumentParser()
parser.add_argument('--archives',type=pathlib.Path,default=pathlib.Path('archives'))
parser.add_argument('--download',action='store_true')
parser.add_argument('--output',type=pathlib.Path,default=pathlib.Path('lib/stats-data'))
args=parser.parse_args()
args.archives.mkdir(parents=True,exist_ok=True)
args.output.mkdir(parents=True,exist_ok=True)
names={};teams=[];grounds=[];bat=collections.defaultdict(lambda:[0]*8);death=collections.defaultdict(lambda:[0]*4);venue=collections.defaultdict(lambda:[0]*6);coverage=collections.defaultdict(lambda:[0,'9999','0000'])
credited={'bowled','caught','caught and bowled','lbw','stumped','hit wicket'}
def index(pool,value):
 if value not in pool:pool.append(value)
 return pool.index(value)
def key(d,player):
 return d.get('registry',{}).get('people',{}).get(player,player)
def identify(info,player,date):
 ident=key(info,player)
 if ident not in names or date>names[ident][0]: names[ident]=(date,player)
 return ident
for fmt,archive in enumerate(['tests','odis','t20s']):
 path=args.archives/(archive+'.zip')
 if args.download:urllib.request.urlretrieve(f'https://cricsheet.org/downloads/{archive}_json.zip',path)
 with zipfile.ZipFile(path) as z:
  if fmt==0:(args.output/'LICENSE.txt').write_bytes(z.read('LICENSE.txt'))
  for filename in z.namelist():
   if not filename.endswith('.json'):continue
   m=json.loads(z.read(filename));info=m['info']; gender=0 if info['gender']=='male' else 1;date=info['dates'][0];year=int(date[:4]);sides=info['teams']
   if len(sides)!=2:continue
   cov=coverage[(fmt,gender)];cov[0]+=1;cov[1]=min(cov[1],date);cov[2]=max(cov[2],date)
   teamids=[index(teams,t) for t in sides];ground=index(grounds,info.get('venue') or 'Unknown venue')
   outcome=info.get('outcome',{});winner=outcome.get('winner');result=outcome.get('result')
   for i,side in enumerate(sides):
    v=venue[(fmt,gender,year,teamids[i],ground)];v[0]+=1
    if winner==side:v[1]+=1
    elif winner in sides:v[2]+=1
    elif result=='tie':v[3]+=1
    elif result=='draw':v[4]+=1
    else:v[5]+=1
    for player in info.get('players',{}).get(side,[]):
     ident=identify(info,player,date);bat[(fmt,gender,year,ident,teamids[i],teamids[1-i])][0]+=1
   for inn in m.get('innings',[]):
    if inn.get('super_over') or inn.get('team') not in sides:continue
    i=sides.index(inn['team']);players={};died=set();deathmatch=collections.defaultdict(lambda:[0]*3)
    for over in inn.get('overs',[]):
     for delivery in over.get('deliveries',[]):
      striker=delivery['batter'];non=delivery['non_striker'];bowler=delivery['bowler'];extras=delivery.get('extras',{});runs=delivery['runs'];legal='wides' not in extras and 'noballs' not in extras
      for pl in (striker,non):players.setdefault(pl,[0,0])
      players[striker][0]+=runs['batter'];players[striker][1]+=int(legal)
      for w in delivery.get('wickets',[]):
       out=w['player_out'];players.setdefault(out,[0,0])
       if w['kind']!='retired hurt':died.add(out)
      if fmt==2 and over['over'] in range(15,20):
       b=deathmatch[bowler];b[0]+=int(legal);b[1]+=runs['total']-extras.get('byes',0)-extras.get('legbyes',0)-extras.get('penalty',0);b[2]+=sum(w['kind'] in credited for w in delivery.get('wickets',[]))
    for player,(runs,balls) in players.items():
     ident=identify(info,player,date);a=bat[(fmt,gender,year,ident,teamids[i],teamids[1-i])]
     a[1]+=1;a[2]+=int(player in died);a[3]+=runs;a[4]+=balls;a[5]+=int(runs>=100);a[6]+=int(50<=runs<100);a[7]=max(a[7],runs)
    for player,values in deathmatch.items():
     ident=identify(info,player,date);a=death[(gender,year,ident,teamids[1-i],teamids[i])];a[0]+=1
     for k,v in enumerate(values,1):a[k]+=v
players=sorted(names);idx={p:i for i,p in enumerate(players)}
data={'version':1,'players':[[p,names[p][1]] for p in players],'teams':teams,'venues':grounds,'coverage':[[*k,*v] for k,v in sorted(coverage.items())],
'batting':[[f,g,y,idx[p],t,o,*v] for (f,g,y,p,t,o),v in sorted(bat.items())],
'death':[[g,y,idx[p],t,o,*v] for (g,y,p,t,o),v in sorted(death.items())],
'venue':[[*k,*v] for k,v in sorted(venue.items())]}
raw=json.dumps(data,separators=(',',':'),ensure_ascii=False).encode();encoded=base64.b64encode(gzip.compress(raw,compresslevel=9,mtime=0)).decode()
for p in args.output.glob('chunk-*.mjs'):p.unlink()
chunks=[]
for i in range(0,len(encoded),48000):
 name=f'chunk-{i//48000:03}.mjs';(args.output/name).write_text('export default '+json.dumps(encoded[i:i+48000])+';\n');chunks.append(name)
(args.output/'index.mjs').write_text(''.join(f'import c{i} from "./{name}";\n' for i,name in enumerate(chunks))+'export default ['+','.join(f'c{i}' for i in range(len(chunks)))+'].join("");\n')
print('matches',sum(v[0] for v in coverage.values()),'bat rows',len(bat),'death rows',len(death),'venue rows',len(venue),'players',len(players),'raw',len(raw),'base64',len(encoded),'chunks',len(chunks),'coverage',data['coverage'])
