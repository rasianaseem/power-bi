import csv, random, math, datetime as dt
random.seed(2026)
O='data/day3/'  # run from the repo root
days=[dt.date(2026,1,1)+dt.timedelta(i) for i in range(365)]
def w(path,hdr,rows):
    with open(path,'w',newline='') as f:
        c=csv.writer(f);c.writerow(hdr);c.writerows(rows)
# CSE: app usage
feat=[('F1','Login','Account'),('F2','Profile','Account'),('F3','Search','Shopping'),('F4','Cart','Shopping'),('F5','Payment','Shopping'),('F6','Notifications','Engagement')]
dev=[('D1','Android phone','Mobile'),('D2','iPhone','Mobile'),('D3','Desktop browser','Web'),('D4','Tablet','Mobile')]
w(O+'shopping_app_health/features.csv',['FeatureID','Feature','Module'],feat)
w(O+'shopping_app_health/devices.csv',['DeviceID','Device','Platform'],dev)
fb={'F1':900,'F2':150,'F3':700,'F4':400,'F5':250,'F6':300}
db={'D1':0.45,'D2':0.25,'D3':0.22,'D4':0.08}
er={'F1':0.010,'F2':0.006,'F3':0.008,'F4':0.012,'F5':0.020,'F6':0.005}
rows=[]
for d in days:
    trend=1+0.35*(d.timetuple().tm_yday/365)
    fest=1.35 if (d.month==10 and d.day>=15) or (d.month==11 and d.day<=15) else 1
    wk=1.15 if d.weekday()>=5 else 1
    for f,_,_ in feat:
        for de,_,_ in dev:
            s=round(fb[f]*db[de]*trend*fest*wk*random.uniform(.85,1.15))
            r=er[f]
            if f=='F5' and de=='D1' and d.month==8: r*=6   # buggy Android release in August
            e=sum(1 for _ in range(0)) or round(s*r*random.uniform(.6,1.4))
            rows.append([d.isoformat(),f,de,s,e])
w(O+'shopping_app_health/app_usage_2026.csv',['Date','FeatureID','DeviceID','Sessions','Errors'],rows)
# Zoology: wildlife survey
sp=[('S1','Great Hornbill','Bird','Vulnerable'),('S2','Malabar Pied Hornbill','Bird','Near threatened'),('S3','Indian Peafowl','Bird','Least concern'),('S4','Asian Elephant','Mammal','Endangered'),('S5','Gaur','Mammal','Vulnerable'),('S6','Lion-tailed Macaque','Mammal','Endangered'),('S7','King Cobra','Reptile','Vulnerable'),('S8','Mugger Crocodile','Reptile','Vulnerable')]
site=[('L1','Anamalai','Evergreen forest','Tamil Nadu'),('L2','Silent Valley','Evergreen forest','Kerala'),('L3','Bandipur','Dry deciduous forest','Karnataka'),('L4','Dandeli','Moist deciduous forest','Karnataka'),('L5','Periyar','Wetland and forest','Kerala')]
w(O+'wildlife_survey/species.csv',['SpeciesID','Species','Group','IUCNStatus'],sp)
w(O+'wildlife_survey/sites.csv',['SiteID','Site','Habitat','State'],site)
# base mean count per survey by site x species
base={}
pref={'S1':{'L1':4,'L2':3,'L4':6,'L5':2,'L3':.5},'S2':{'L4':7,'L1':2,'L5':3,'L2':1,'L3':.5},'S3':{'L3':9,'L4':3,'L5':4,'L1':2,'L2':1},
      'S4':{'L3':6,'L5':5,'L1':3,'L4':2,'L2':1},'S5':{'L3':8,'L1':4,'L5':3,'L4':2,'L2':1},'S6':{'L2':6,'L1':4,'L5':1,'L4':.3,'L3':.1},
      'S7':{'L4':.8,'L2':.6,'L1':.5,'L5':.4,'L3':.1},'S8':{'L5':3,'L3':1,'L4':1,'L1':.3,'L2':.1}}
rows=[]
for d in days:
    for l,*_ in site:
        if d.weekday() not in (1,4,6): continue   # surveys 3 days a week
        mons=0.45 if d.month in (6,7,8) else 1   # fewer surveys/sightings in monsoon
        winter=1.4 if d.month in (12,1,2) else 1
        for s,*_ in sp:
            lam=pref[s][l]*mons*(winter if s in('S1','S2','S3') else 1)
            if s in ('S7','S8') and d.month in (3,4,5): lam*=1.8  # reptiles more active in summer
            n=0
            # poisson
            L=math.exp(-lam);k=0;p=1
            while True:
                p*=random.random()
                if p<L: break
                k+=1
            if k>0: rows.append([d.isoformat(),s,l,k,random.choice([2,2,3,3,3,4])])
w(O+'wildlife_survey/sightings_2026.csv',['Date','SpeciesID','SiteID','AnimalsSeen','Observers'],rows)
# Physics: solar panel test stations
pan=[('P1','Monocrystalline',22.0),('P2','Polycrystalline',18.5),('P3','Thin film',13.0)]
stn=[('T1','Jodhpur','Rajasthan',26.3),('T2','Pune','Maharashtra',18.5),('T3','Chennai','Tamil Nadu',13.1),('T4','Shillong','Meghalaya',25.6)]
w(O+'solar_panel_performance/panels.csv',['PanelID','PanelType','EfficiencyPct'],pan)
w(O+'solar_panel_performance/stations.csv',['StationID','City','State','Latitude'],stn)
sun={'T1':6.4,'T2':5.6,'T3':5.4,'T4':4.4}
monsoon={'T1':0.85,'T2':0.55,'T3':0.9,'T4':0.5}
rows=[]
for d in days:
    for t,*_ in stn:
        season=1+0.12*math.cos((d.timetuple().tm_yday-120)/365*2*math.pi)
        m=monsoon[t] if d.month in (6,7,8,9) else 1
        if t=='T3' and d.month in (10,11,12): m*=0.8  # NE monsoon in Chennai
        sh=max(0.5,sun[t]*season*m*random.uniform(.75,1.15))
        amb={'T1':28,'T2':25,'T3':30,'T4':18}[t]+6*math.sin((d.timetuple().tm_yday-30)/365*2*math.pi)
        for p,_,eff in pan:
            ptemp=amb+sh*3.2+random.uniform(-2,2)
            loss=1-0.004*max(0,ptemp-25)*(0.6 if p=='P3' else 1)
            kwh=round(sh*1.6*eff/100*loss*10,2)  # 10 m2 array
            rows.append([d.isoformat(),p,t,kwh,round(sh,1),round(ptemp,1)])
w(O+'solar_panel_performance/solar_readings_2026.csv',['Date','PanelID','StationID','EnergyKWh','SunHours','PanelTempC'],rows)
