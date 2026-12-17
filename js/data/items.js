'use strict';
// ---------- ITEMS ----------
const STRAINS={
 kush:{name:'Alley Kush',short:'Kush',seed:15,base:30,days:3,bud:'#a8d870',leaf:'#4f9a3c'},
 glue:{name:'Gutter Glue',short:'Glue',seed:40,base:65,days:4,bud:'#d0f0c0',leaf:'#3f8a4a'},
 violet:{name:'Velvet Violet',short:'Violet',seed:90,base:120,days:5,bud:'#b48ae8',leaf:'#3a7a4a'},
 coca:{name:'Snow Leaf',short:'Snow',seed:120,base:0,days:6,bud:'#e03a3a',leaf:'#2f7a3a',hard:true,raw:'raw_leaf'},
 poppy:{name:'Red Poppy',short:'Poppy',seed:100,base:0,days:5,bud:'#e04a4a',leaf:'#6a9a5a',hard:true,raw:'raw_pod'},
};
const SKEYS=Object.keys(STRAINS).filter(k=>!STRAINS[k].hard);
const HARD={
 white:{name:'White Line',d:'A cut powder that sells high in Hillcrest and the Harbor.',base:170,od:0.01,col:'#f4f4f8',recipe:[['raw_leaf',5]],make:2},
 tar:{name:'Black Tar',d:'Sticky, dark and dangerous. Overdoses happen.',base:210,od:0.035,col:'#2a1a12',recipe:[['raw_pod',4]],make:2},
 blue:{name:'Blue Glass',d:'Crystal shards cooked from a lab kit. The fumes draw attention.',base:140,od:0.015,col:'#6ac8f0',recipe:[['labkit',1]],make:3,fumes:true},
 pink:{name:'Pink Lace',d:'Pressed pink powder, cut from poppy base with a lab kit. Massive money, massive overdose risk.',base:300,od:0.09,col:'#f0a0c8',recipe:[['raw_pod',2],['labkit',1]],make:4,fumes:true},
};
const HKEYS=Object.keys(HARD);
const FISH=[
 {id:'sardine',name:'Sardine',p:20,diff:1,w:30,c:['#8aa8c8','#d8e8f0','#5a7898'],len:9},
 {id:'anchovy',name:'Anchovy',p:15,diff:1,w:28,c:['#9a9aa8','#e0e0e8','#6a6a78'],len:8},
 {id:'herring',name:'Herring',p:25,diff:2,w:22,c:['#6a8ac0','#e8f0f8','#3a5a90'],len:10},
 {id:'mackerel',name:'Mackerel',p:40,diff:2,w:16,c:['#3a8a7a','#e0f0e8','#1a4a4a'],len:11,stripe:true},
 {id:'perch',name:'Sea Perch',p:35,diff:2,w:15,c:['#e0904a','#f8e0b0','#a05a2a'],len:10,day:true},
 {id:'snapper',name:'Red Snapper',p:60,diff:3,w:10,c:['#e04a4a','#f8c0b0','#a02a2a'],len:11,rain:true},
 {id:'squid',name:'Squid',p:70,diff:3,w:9,c:['#e8a0c0','#fff0f8','#b06a90'],len:10,night:true,squid:true},
 {id:'halibut',name:'Halibut',p:90,diff:3,w:7,c:['#8a7a5a','#e8e0d0','#5a4a3a'],len:12,day:true},
 {id:'eel',name:'Eel',p:85,diff:4,w:6,c:['#3a5a3a','#8aa07a','#1a3a1a'],len:14,night:true,eel:true},
 {id:'tuna',name:'Tuna',p:130,diff:4,w:4,c:['#2a4a8a','#c0d0e8','#1a2a5a'],len:13},
 {id:'octopus',name:'Octopus',p:160,diff:5,w:2,c:['#a85ac0','#e0b0f0','#6a2a8a'],len:10,day:true,octo:true},
 {id:'kingfish',name:'The Kingfish',p:1200,diff:6,w:0.5,c:['#f0c040','#fff0b0','#b08010'],len:14,minLv:5},
];
for(const f of FISH)f.pool=['ocean','harbor'];
FISH.push(
 {id:'swordfish',name:'Swordfish',p:180,diff:4,w:4,c:['#5a6a9a','#d0d8f0','#2a3a6a'],len:14,pool:['harbor']},
 {id:'shark',name:'Leopard Shark',p:240,diff:5,w:2.5,c:['#8a8a8a','#e0e0e0','#4a4a4a'],len:14,pool:['harbor'],stripe:true},
 {id:'marlin',name:'The Blue Ghost',p:1800,diff:7,w:0.4,c:['#3a8ae0','#d0f0ff','#1a4a9a'],len:14,minLv:7,pool:['harbor']},
 {id:'trout',name:'Rainbow Trout',p:45,diff:2,w:26,c:['#7aa070','#f0d0c0','#e0708a'],len:10,pool:['river'],stripe:true},
 {id:'bass',name:'Largemouth Bass',p:55,diff:2,w:20,c:['#5a7a3a','#d8e0b0','#2a4a1a'],len:11,pool:['river']},
 {id:'catfish',name:'Catfish',p:65,diff:3,w:14,c:['#6a5a4a','#c8b8a0','#3a2a1a'],len:12,night:true,pool:['river']},
 {id:'salmon',name:'King Salmon',p:110,diff:4,w:7,c:['#c06a5a','#f8d0c0','#7a3a2a'],len:13,rain:true,pool:['river']},
 {id:'sturgeon',name:'Old Gus',p:1500,diff:7,w:0.4,c:['#5a5a4a','#c0c0a8','#2a2a1a'],len:14,minLv:6,pool:['river']},
);
const ITEMS={
 can:{name:'Watering can',type:'tool',desc:'Hold it and press E by a pot to water.'},
 rod:{name:'Fishing rod',type:'tool',desc:'Hold it near water and press E to cast.'},
 fert:{name:'Fertilizer',type:'fert',desc:'Used automatically when you plant. +2 bags.',p:12},
 drink:{name:'Energy drink',type:'food',desc:'Hold and press E to drink. +25 energy.',energy:25,p:4},
 bait:{name:'Bait',type:'bait',desc:'Used automatically when you cast. Fish bite faster.',p:1},
 trash_can:{name:'Soda can',type:'trash',desc:'Somebody\'s litter. Worth nothing.',p:1},
 trash_boot:{name:'Old boot',type:'trash',desc:'Soggy. Not your size.',p:1},
 driftwood:{name:'Driftwood',type:'trash',desc:'Smooth and sun-bleached.',p:3},
};
for(const k of Object.keys(STRAINS)){const s=STRAINS[k];
  ITEMS['seed_'+k]={name:s.name+' seeds',type:'seed',strain:k,desc:'Hold and press E by an empty pot to plant.',p:Math.floor(s.seed/2)};
  if(!s.hard)ITEMS['bag_'+k]={name:s.name,type:'product',strain:k,desc:'Sell to buyers or deliver for quests. Cops take it if they catch you.',p:0};}
ITEMS.raw_leaf={name:'Snow Leaf leaves',type:'raw',desc:'Raw leaves. Process them at a lab bench into White Line.',p:0};
ITEMS.raw_pod={name:'Poppy pods',type:'raw',desc:'Raw pods. Process them at a lab bench into Black Tar or Pink Lace.',p:0};
ITEMS.labkit={name:'Lab kit',type:'raw',desc:'Glassware and supplies from Sly. Used at a lab bench.',p:0};
ITEMS.strips={name:'Test strips',type:'safety',desc:'Handed out automatically with hard sales. Halves the chance of an overdose.',p:0};
ITEMS.narcan={name:'Narcan',type:'safety',desc:'If a buyer overdoses, you can use this to bring them back.',p:0};
for(const k of HKEYS)ITEMS['hd_'+k]={name:HARD[k].name,type:'product',hard:k,desc:HARD[k].d+' Cops take it if they catch you, and possession hits harder.',p:0};
const PRODUCT_IDS=SKEYS.map(k=>'bag_'+k).concat(HKEYS.map(k=>'hd_'+k));
FISH.push(
 {id:'puffer',name:'Pufferfish',p:110,diff:3,w:6,c:['#d8c060','#f8f0c0','#8a7a2a'],len:8,pool:['harbor'],puff:true,day:true},
 {id:'yellowtail',name:'Yellowtail',p:95,diff:3,w:8,c:['#6a8ac0','#f0f0e0','#e8c020'],len:12,pool:['ocean'],stripe:true},
 {id:'smallmouth',name:'Smallmouth Bass',p:70,diff:3,w:12,c:['#8a7a4a','#e0d8b0','#4a3a1a'],len:11,pool:['river'],stripe:true},
 {id:'batray',name:'Bat Ray',p:150,diff:4,w:4,c:['#4a4a52','#b8b8c0','#2a2a32'],len:12,pool:['harbor'],night:true,ray:true},
 {id:'barracuda',name:'Barracuda',p:140,diff:4,w:4,c:['#8a9aa8','#e8f0f0','#3a4a5a'],len:14,pool:['ocean','harbor'],stripe:true},
 {id:'mahi',name:'Mahi-Mahi',p:170,diff:4,w:3.5,c:['#3ac07a','#f0e040','#1a7a9a'],len:13,pool:['ocean'],day:true},
 {id:'lionfish',name:'Lionfish',p:200,diff:4,w:3,c:['#d86a4a','#f8e8d8','#7a2a1a'],len:9,pool:['harbor'],day:true,stripe:true},
 {id:'steelhead',name:'Steelhead',p:160,diff:4,w:5,c:['#8aa0b8','#f0d8d8','#c86a8a'],len:13,pool:['river'],rain:true,stripe:true},
 {id:'pike',name:'Northern Pike',p:130,diff:4,w:5,c:['#5a7a3a','#e8e0a0','#2a4a1a'],len:14,pool:['river'],stripe:true},
 {id:'seabass',name:'Giant Sea Bass',p:320,diff:5,w:1.6,c:['#3a3a4a','#a8a8b8','#1a1a2a'],len:14,pool:['ocean'],night:true},
 {id:'opah',name:'Opah Moonfish',p:650,diff:6,w:0.9,c:['#e04a6a','#f8d0a0','#a01a3a'],len:12,pool:['ocean'],minLv:4,exotic:true},
 {id:'sailfish',name:'Sailfish',p:1000,diff:6,w:0.7,c:['#2a5ab0','#d0e0f8','#1a2a6a'],len:14,pool:['ocean'],day:true,minLv:5,exotic:true,stripe:true},
 {id:'bluefin',name:'Bluefin Tuna',p:900,diff:6,w:0.8,c:['#1a2a6a','#c0c8e0','#0a1a4a'],len:14,pool:['harbor'],minLv:5,exotic:true},
 {id:'oarfish',name:'Oarfish',p:1100,diff:6,w:0.6,c:['#c0c8d8','#f8f8ff','#e04040'],len:15,pool:['ocean'],night:true,minLv:6,exotic:true,eel:true},
 {id:'gar',name:'Alligator Gar',p:900,diff:6,w:0.7,c:['#6a6a3a','#c8c090','#3a3a1a'],len:15,pool:['river'],night:true,minLv:5,exotic:true},
 {id:'koi',name:'Ghost Koi',p:800,diff:6,w:0.6,c:['#f0f0f0','#ffffff','#e05a2a'],len:11,pool:['river'],day:true,minLv:5,exotic:true},
 {id:'dorado',name:'Golden Dorado',p:1300,diff:6,w:0.4,c:['#f0b020','#fff0a0','#c06010'],len:13,pool:['river'],rain:true,minLv:7,exotic:true},
 {id:'coelacanth',name:'The Living Fossil',p:4000,diff:7,w:0.25,c:['#3a5a8a','#a0c0e0','#e8e8f0'],len:14,pool:['ocean'],night:true,rain:true,minLv:9},
);
for(const f of FISH)ITEMS['fish_'+f.id]={name:f.name,type:'fish',fish:f,desc:`Sells for ${fmt(f.p)} clean at Sterling's. Hold and press E to eat (+${Math.round(clamp(f.p/3,5,60))} energy).`,p:f.p,energy:Math.round(clamp(f.p/3,5,60))};
const TRINKETS={
 t_coin:{name:'Lucky Coin',d:'+1% casino comps every morning, whatever your Player level.',src:'Challenge: House money I'},
 t_lure:{name:'Lucky Lure',d:'Fish bite twice as fast.',src:'Challenge: Big catch I'},
 t_gloves:{name:'Green Thumb Gloves',d:'+1 bag from every harvest.',src:'Challenge: Green thumb II'},
 t_grill:{name:'Silver Grill',d:'+10% sale prices. Buyers trust a shiny smile.',src:'Challenge: Moving weight II'},
 t_vest:{name:'Kevlar Vest',d:'If you get busted you keep half your product and lose less cash.',src:'Sly · 3 Cred',cred:3},
 t_foot:{name:"Rabbit's Foot",d:'Rare fish bite much more often.',src:'Sly · 3 Cred',cred:3},
 t_fakeid:{name:'Fake ID',d:'+$1,500 to the casino cage limit.',src:'Sly · 4 Cred',cred:4},
 t_scanner:{name:'Police Scanner',d:'Cops show on your map. Cops notice you 20% less.',src:'Sly · 5 Cred',cred:5},
 t_ghost:{name:'Ghost Hood',d:'Heat drops twice as fast.',src:'Sly · 6 Cred',cred:6},
 t_compass:{name:'Old Compass',d:'Bus rides are free and take no time.',src:'Story: Chapter 4'},
 t_watch:{name:'Gold Watch',d:'+5 drip.',src:'Boutique · $5,000',cost:5000},
 t_rollie:{name:'Diamond Watch',d:'+10 drip.',src:'Boutique · $25,000',cost:25000},
 t_ring:{name:'Kingpin Ring',d:'+25% rep, +5% sale prices. The streets know.',src:'Story: Chapter 6'},
 t_hook:{name:"Nathan's Lucky Hook",d:'Fish bite 25% faster and your catch bar is a little bigger.',src:'Family bond 50'},
 t_photo:{name:'Family Photo',d:'You always wake up with at least 80% energy.',src:'Family bond 75'},
 t_locket:{name:"Jenn's Locket",d:'Heat cools 25% faster overnight. +3 drip.',src:'Family bond 95'},
 t_pager:{name:"Candy's Pager",d:'Candy buzzes you when cops are close. Cops notice you 15% less and give up chases sooner.',src:"Side story: Candy's Way Out"},
 t_fang:{name:'Viper Fang',d:'+10% odds in every fight.',src:'Side story: The Vipers'},
 t_chip:{name:'Tidewater Chip',d:'+$1,000 cage limit and +2% casino comps.',src:'Side story: The Tidewater Job'},
 t_masterkey:{name:'Master Key',d:'Theft is easier: a wider sweet spot on every lock.',src:'Collection: all stolen goods'},
 t_trophy:{name:'Angler Trophy',d:'Fish sell for 25% more.',src:'Collection: every fish species'},
 t_style:{name:'Style Icon Pin',d:'+6 drip.',src:'Collection: every piece of clothing'},
 drawing:{name:"Mia's Drawing",d:'A crayon drawing of you and Mia. +10% XP from everything.',src:'Family: earn Jess\'s trust'},
};
for(const k in TRINKETS)ITEMS[k]={name:TRINKETS[k].name,type:'trinket',desc:TRINKETS[k].d+' Equip it in your wardrobe (C).',p:0};
ITEMS.crate={name:"Ines's crate",type:'quest',desc:'Heavy. Don\'t ask what\'s inside. Take it to Sly in the Flats.',p:0};
ITEMS.rod2={name:'Kingfisher Rod',type:'tool',desc:'A legendary rod. Hold it near water and press E. Hooks fish up to ★6 (exotics and the Kingfish).',p:0};
const hasT=id=>S.trink&&S.trink.includes(id);
const WEAPONS={w_knucks:{name:'Brass knuckles',power:1.5,d:'A little extra in your punch.'},w_bat:{name:'Baseball bat',power:2,d:'Classic. Swings for the fences.'},w_taser:{name:'Taser',power:2.5,d:'Drops people without hurting them. Not illegal to carry.'},w_knife:{name:'Switchblade',power:3,d:'Illegal. Cops take it if they bust you.',illegal:true},w_pistol:{name:'Pistol',power:5,d:'Very illegal. Ends most arguments, but a bust with it costs you a lot more.',illegal:true}};
for(const k in WEAPONS)ITEMS[k]={name:WEAPONS[k].name,type:'weapon',desc:WEAPONS[k].d+` Fight power ${WEAPONS[k].power}. Used automatically in fights.`,p:0};
ITEMS.lockpick={name:'Lockpick set',type:'tool',desc:'Lets you break into parked cars at night.'};
ITEMS.uniform={name:'Staff uniform',type:'tool',desc:'A Tidewater Casino staff uniform. Sal says it gets you past the floor staff.'};
ITEMS.crowbar={name:'Crowbar',type:'tool',desc:'Lets you break into Hillcrest homes late at night (midnight-4am).'};
const LOOT={l_phone:['Smartphone',60],l_laptop:['Laptop',150],l_console:['Game console',120],l_ball:['Signed baseball',350],l_watch:['Gold watch',300],l_ring:['Diamond ring',600],l_guitar:['Vintage guitar',450],l_coin:['Rare coin',800],l_painting:['Oil painting',1200],l_statue:['Jade statue',1500]};
for(const k in LOOT)ITEMS[k]={name:LOOT[k][0],type:'loot',desc:`Stolen. Street value about ${fmt(LOOT[k][1])}. Fences pay less.`,p:LOOT[k][1]};
const LOOT_PP=['l_phone','l_phone','l_watch','l_ring','l_coin'],LOOT_CAR=['l_phone','l_laptop','l_console','l_ball','l_laptop'],LOOT_HOUSE=['l_watch','l_ring','l_guitar','l_coin','l_painting','l_statue'];
