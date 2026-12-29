"""Regenera pagina/datos.json y pagina/mascotas.json (valores de cada mascota en su nivel mínimo y máximo) desde una copia de NotEnoughUpdates-REPO (licencia MIT).

    git clone --depth 1 https://github.com/NotEnoughUpdates/NotEnoughUpdates-REPO ../neu
    python pagina/actualizar-datos.py ../neu
"""
import json,glob,re,sys
from pathlib import Path
if len(sys.argv)!=2:sys.exit(__doc__)
R=sys.argv[1]
load=lambda f:json.load(open(f,encoding='utf8'))
RAR=['COMMON','UNCOMMON','RARE','EPIC','LEGENDARY','MYTHIC','DIVINE','SPECIAL','VERY SPECIAL','ULTIMATE','SUPREME','ADMIN']
stock={x['id']:x['stock'] for x in load(R+'/constants/bazaarstocks.json')}
strip=lambda s:re.sub('§.','',s)
rx=re.compile(r'^(?:a )?(VERY SPECIAL|SPECIAL|COMMON|UNCOMMON|RARE|EPIC|LEGENDARY|MYTHIC|DIVINE|ULTIMATE|SUPREME|ADMIN)\b ?(.*?)(?: a)?$')
def cat(i,tail,d):
    if re.search(r'_NPC$',i):return 'NPC'
    if re.search(r'_(MONSTER|BOSS|ANIMAL|MINIBOSS|SC|MOB)$',i) :return 'Mobs'
    if d['itemid']=='minecraft:enchanted_book' and ';' in i:return 'Encantamientos'
    if 'ATTRIBUTE_SHARD' in i:return 'Shards'
    if '_GENERATOR_' in i:return 'Minions'
    t=tail
    if 'PET' in t.split() or (';' in i and '[Lvl' in d['displayname']):return 'Mascotas'
    if re.search('COSMETIC|DYE|SKIN',t) or '_SKIN' in i or i.startswith('DYE_'):return 'Cosméticos'
    if re.search('HELMET|CHESTPLATE|LEGGINGS|BOOTS',t):return 'Armaduras'
    if re.search('NECKLACE|CLOAK|BELT|GLOVES|BRACELET',t):return 'Equipamiento'
    if re.search('ACCESSORY|HATCESSORY',t):return 'Accesorios'
    if re.search('SWORD|BOW|WAND|LONGSWORD',t):return 'Armas'
    if re.search(r'AXE|HOE|SHOVEL|DRILL|ROD|SHEARS|GAUNTLET|VACUUM|CHISEL|LASSO|NET',t):return 'Herramientas'
    if 'REFORGE STONE' in t:return 'Piedras de reforge'
    return 'Materiales y otros'
def q(s):
    s=str(s);a,_,b=s.rpartition(':')
    try:return [a,float(b)] if a else [s,1]
    except ValueError:return [s,1]
def num(p):p[1]=int(p[1]) if p[1]==int(p[1]) else p[1];return p
I=[];X=[];ids=set();slug={}
for f in sorted(glob.glob(R+'/items/*.json')):
    d=load(f);i=d['internalname'];ids.add(i);lore=d['lore'];r=-1;tail=''
    for l in reversed(lore):
        m=rx.match(strip(l).strip())
        if m:r=RAR.index(m[1]);tail=m[2];break
    name=d['displayname']
    if d['itemid']=='minecraft:enchanted_book' and strip(name)=='Enchanted Book' and lore:
        name=next((l for l in lore if re.search(r' ([IVX]+|\d+)$',strip(l).strip())),None)
        if not name:
            q_=i.split(';');name='§9'+q_[0].replace('ULTIMATE_','').replace('_',' ').title()+(' '+q_[1] if len(q_)>1 else '')
    m=re.search(r'Value:"([A-Za-z0-9+/=]+)"',d['nbttag']) if 'skull' in d['itemid'] else None
    tex=''
    if m:
        import base64
        try:
            u=re.search(rb'texture/([0-9a-f]+)',base64.b64decode(m[1]+'==='));tex=u[1].decode() if u else ''
        except Exception:pass
    s=re.sub('[^A-Za-z0-9]','-',i.replace('-','--'));slug.setdefault(s,[]).append(i)
    info=next((u for u in d.get('info')or[] if str(u).startswith('https://')),'')
    I.append([i,name,'\n'.join(lore),r,cat(i,tail,d),tex,info,stock.get(i,''),[d.get('island'),d.get('x'),d.get('y'),d.get('z')] if d.get('island') else 0,d['itemid']])
    seen=set()
    L=list(d.get('recipes')or[])
    if d.get('recipe'):L.insert(0,{**d['recipe'],'type':'crafting'})
    for r in L:
        t=r['type'];o={'t':t,'s':i}
        if t=='crafting':
            g=[r.get(a+b) or '' for a in 'ABC' for b in '123'];o['g']=[num(q(x)) if x else 0 for x in g]
            o['o']=[[r.get('overrideOutputId') or i,int(float(r.get('count') or 1))]];S={}
            for x in o['g']:
                if x:S[x[0]]=S.get(x[0],0)+x[1]
            o['i']=[[a,b] for a,b in S.items()]
            if not o['i']:continue
        elif t=='forge':o['i']=[num(q(x)) for x in r['inputs']];o['o']=[[r.get('overrideOutputId') or i,int(r.get('count') or 1)]];o['d']=r.get('duration',0)
        elif t=='npc_shop':o['i']=[num(q(x)) for x in r['cost']];o['o']=[num(q(r['result']))]
        elif t=='trade':c=num(q(r['cost']));o['i']=[[c[0],r.get('min') or c[1]]];o['o']=[num(q(r['result']))];o['m']=r.get('max')
        elif t=='katgrade':o['i']=[num(q(x)) for x in r.get('items')or[]]+[[r['input'],1],['SKYBLOCK_COIN',r.get('coins',0)]];o['o']=[[r['output'],1]];o['d']=r.get('time',0)
        elif t=='drops':
            o['i']=[];o['n']=r.get('name','');o['l']=r.get('level');o['o']=[]
            for x in r['drops']:
                if isinstance(x,str):x={'id':x}
                a=num(q(x['id']));o['o'].append([a[0],a[1],x.get('chance') or ''])
        k=json.dumps(o,sort_keys=True)
        if k not in seen:seen.add(k);X.append(o)
print('items',len(I),'recetas',len(X),'colisiones',[v for v in slug.values() if len(v)>1][:5],file=sys.stderr)
import collections
print(collections.Counter(x[4] for x in I),collections.Counter(x[3] for x in I),'tex',sum(bool(x[5]) for x in I),file=sys.stderr)
print('ids sin item',collections.Counter(a[0] for x in X for a in x['i']+x['o'] if a[0] not in ids).most_common(12),file=sys.stderr)
js=json.dumps({'items':I,'recipes':X},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c').replace('\u2028','').replace('\u2029','')
D=Path(__file__).with_name('datos.json');D.write_text(js+'\n',encoding='utf8',newline='\n');print(D,len(js.encode())/1e6,'MB',file=sys.stderr)
Path(__file__).with_name('mascotas.json').write_text(json.dumps(load(R+'/constants/petnums.json'),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8',newline='\n')
