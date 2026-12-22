/* VALORANT Pistol Buy Guide - preços e slots das habilidades compráveis.
   k(id, rótulo, preço, máximo, apelidos usados nas compras, nome oficial em inglês, tecla, slot)
   O apelido vale no singular e no plural. "2 Curas" (Reyna) é um apelido inteiro: 1 carga grátis + 1 comprada. */
'use strict';
window.VBG_KITS = (function(){
  const k = (id,label,price,max,aliases,api,shortcut,slot) => ({id,label,price,max:max||1,aliases:aliases||[],api:api||[],shortcut:shortcut||'C',slot:slot||''});
  return {
    'Hush':[k('bang','BANG',250,1,['bang'],['Flashbulb'],'Q','ability1'),k('flow','FLOW',200,1,['flow'],['Flow'],'C','grenade')],
    'Iso':[k('undercut','UNDERCUT',300,1,['undercut'],['Undercut'],'Q','ability1'),k('contingency','CONTINGENCY',200,1,['contingency'],['Contingency'],'C','grenade')],
    'Jett':[k('smoke','SMOKE',200,2,['smoke','smokes'],['Cloudburst'],'C','grenade'),k('updraft','UPDRAFT',150,1,['updraft'],['Updraft'],'Q','ability1')],
    'Neon':[k('stun','STUN',200,1,['stun'],['Relay Bolt'],'Q','ability1'),k('parede','PAREDE',300,1,['parede'],['Fast Lane'],'C','grenade')],
    'Phoenix':[k('bang','BANG EXTRA',250,1,['bang','segunda bang'],['Curveball'],'E','ability2'),k('molotov','MOLOTOV',200,1,['molotov'],['Hot Hands'],'Q','ability1'),k('parede','PAREDE',150,1,['parede'],['Blaze'],'C','grenade')],
    'Raze':[k('carrinho','CARRINHO',300,1,['carrinho'],['Boom Bot'],'C','grenade'),k('satchel','SATCHEL',200,2,['satchel','satchels'],['Blast Pack'],'Q','ability1')],
    'Reyna':[k('bang','BANG',250,2,['bang','bangs'],['Leer'],'C','grenade'),k('carga','CARGA EXTRA',200,1,['carga adicional','cura','2 curas'],['Devour','Dismiss'],'Q','ability1')],
    'Waylay':[k('lightspeed','LIGHTSPEED',300,1,['lightspeed'],['Lightspeed'],'Q','ability1'),k('saturate','SATURATE',300,1,['saturate'],['Saturate'],'C','grenade')],
    'Yoru':[k('bang','BANG',250,1,['bang'],['Blindside'],'Q','ability1'),k('clone','CLONE',200,1,['clone'],['Fakeout'],'C','grenade'),k('tp','SEGUNDO TP',150,1,['segundo tp'],['Gatecrash'],'E','ability2')],
    'Astra':[k('estrela','ESTRELA EXTRA',150,4,['estrela extra','estrelas extras'],['Astral Form'],'X','passive')],
    'Brimstone':[k('smoke','SMOKE EXTRA',100,2,['smoke extra','smokes extras'],['Sky Smoke'],'E','ability2'),k('molotov','MOLOTOV',250,1,['molotov'],['Incendiary'],'Q','ability1'),k('stim','STIM BEACON',200,1,['stim beacon'],['Stim Beacon'],'C','grenade')],
    'Clove':[k('smoke','SMOKE EXTRA',150,1,['smoke extra'],['Ruse'],'E','ability2'),k('cura','CURA',200,1,['cura'],['Pick-me-up','Pick-Me-Up'],'C','grenade'),k('meddle','MEDDLE',250,1,['meddle'],['Meddle'],'Q','ability1')],
    'Harbor':[k('temporal','TEMPORAL',200,1,['temporal'],['Storm Surge'],'C','grenade'),k('parede','PAREDE',300,1,['parede'],['High Tide'],'Q','ability1')],
    'Miks':[k('smoke','SMOKE EXTRA',100,1,['smoke extra'],['Waveform'],'E','ability2'),k('harmonize','HARMONIZE',200,1,['harmonize'],['Harmonize'],'Q','ability1'),k('mpulse','M-PULSE',250,2,['m-pulse','m-pulses'],['M-pulse','M-Pulse'],'C','grenade')],
    'Omen':[k('smoke','SMOKE EXTRA',150,1,['smoke extra'],['Dark Cover'],'E','ability2'),k('paranoia','PARANOIA',250,1,['paranoia'],['Paranoia'],'Q','ability1'),k('tp','TP',100,2,['tp','tps'],['Shrouded Step'],'C','grenade')],
    'Viper':[k('nuvem','NUVEM / BOLA',200,1,['nuvem','bola'],['Poison Cloud'],'Q','ability1'),k('molotov','MOLOTOV',300,1,['molotov'],['Snake Bite'],'C','grenade')],
    'Breach':[k('bang','BANG',250,2,['bang','bangs'],['Flashpoint'],'Q','ability1'),k('pos','PÓS-CHOQUE',200,1,['pós-choque','pos-choque'],['Aftershock'],'C','grenade')],
    'Fade':[k('predador','PREDADOR',250,2,['predador','predadores','cachorro','cachorros'],['Prowler'],'C','grenade'),k('aprisionar','APRISIONAR',200,1,['aprisionar'],['Seize'],'Q','ability1')],
    'Gekko':[k('wingman','WINGMAN',300,1,['wingman'],['Wingman'],'Q','ability1'),k('mosh','MOSH PIT',250,1,['mosh pit'],['Mosh Pit'],'C','grenade')],
    'KAY/O':[k('flash','FLASH',250,2,['flash','flashes'],['FLASH/drive'],'Q','ability1'),k('granada','GRANADA',200,1,['granada'],['FRAG/ment'],'C','grenade')],
    'Skye':[k('bang','BANG EXTRA',250,1,['bang extra'],['Guiding Light'],'E','ability2'),k('lobo','LOBO',300,1,['lobo'],['Trailblazer'],'Q','ability1'),k('cura','CURA',150,1,['cura'],['Regrowth'],'C','grenade')],
    'Sova':[k('drone','DRONE',400,1,['drone'],['Owl Drone'],'C','grenade'),k('flecha','CHOQUE',150,2,['flecha de choque','flechas de choque'],['Shock Bolt'],'Q','ability1')],
    'Tejo':[k('missil','MÍSSIL EXTRA',150,1,['mísseis extras','missil extra','míssil extra'],['Guided Salvo'],'E','ability2'),k('granada','GRANADA',200,1,['granada'],['Special Delivery'],'Q','ability1'),k('drone','DRONE',400,1,['drone'],['Stealth Drone'],'C','grenade')],
    'Chamber':[k('trap','ARMADILHA',200,1,['armadilha'],['Trademark'],'C','grenade'),k('head','HEADHUNTER / BALA',100,8,['bala headhunter','balas headhunter'],['Headhunter'],'Q','ability1')],
    'Cypher':[k('fio','FIO',200,2,['fio','fios'],['Trapwire'],'C','grenade'),k('jaula','JAULA',100,2,['jaula','jaulas'],['Cyber Cage'],'Q','ability1')],
    'Deadlock':[k('parede','PAREDE',300,1,['parede'],['Barrier Mesh'],'C','grenade'),k('sensor','SENSOR',200,2,['sensor','sensores'],['Sonic Sensor'],'Q','ability1')],
    'Killjoy':[k('alarm','ALARM BOT',200,1,['robô de alarme','alarmbot'],['ALARMBOT','Alarmbot'],'Q','ability1'),k('nano','NANOENXAME',200,2,['nanoenxame','nanoenxames'],['Nanoswarm'],'C','grenade')],
    'Sage':[k('parede','PAREDE',300,1,['parede'],['Barrier Orb'],'C','grenade'),k('lentidao','LENTIDÃO',200,2,['lentidão','lentidões'],['Slow Orb'],'Q','ability1')],
    'Veto':[k('tp','CROSSCUT / TP',200,2,['tp','tps'],['Crosscut'],'C','grenade'),k('choke','CHOKEHOLD',200,1,['chokehold','grudinho'],['Chokehold'],'Q','ability1')],
    'Vyse':[k('parede','PAREDE',200,1,['parede'],['Shear'],'Q','ability1'),k('espinho','ESPINHO',150,2,['espinho','espinhos'],['Razorvine'],'C','grenade')]
  };
})();
