import { STATIONS, Station, km, avail } from './data';
type P = {lat:number;lng:number};
// Straight-line distance x1.3 road factor. SIMULATION: swap for a routing provider for real roads.
const ROAD = 1.3, RESERVE = 10, SPEED = 70;
export type Plan = { distanceKm:number; driveMin:number; chargeMin:number; cost:number; stops:{station:Station; arriveSoc:number; departSoc:number; mins:number}[]; ok:boolean; message?:string };
export function plan(o:P, d:P, soc:number, arriveSoc:number, rangeKm:number, battKwh:number, maxCharge=80): Plan {
  const total = km(o,d)*ROAD; const perPct = rangeKm/100; let pos:P = o, left = total, cur = soc; const stops:Plan['stops']=[]; let chargeMin=0, cost=0;
  for (let guard=0; guard<8; guard++) {
    if ((cur-arriveSoc)*perPct >= left) break;
    const reach = (cur-RESERVE)*perPct;
    // Only online stations with free connectors, reachable with reserve, that make progress.
    const pick = STATIONS.filter(s=>s.online && avail(s)>0).map(s=>({s, leg:km(pos,s)*ROAD, rem:km(s,d)*ROAD}))
      .filter(x=>x.leg<=reach && x.rem<left-5).sort((a,b)=>a.rem-b.rem)[0];
    if (!pick) return { distanceKm:Math.round(total), driveMin:0, chargeMin:0, cost:0, stops, ok:false, message:'No reachable charger with a free connector on this route. Start with more charge or try again later.' };
    const arrive = cur - pick.leg/perPct; const needed = Math.ceil(pick.rem/perPct + arriveSoc + RESERVE);
    const dep = Math.max(arrive+10, Math.min(maxCharge, needed)); const kw = Math.min(Math.max(...pick.s.connectors.map(c=>c.kw)), 50);
    const kwh = (dep-arrive)/100*battKwh; const mins = Math.round(kwh/kw*60);
    stops.push({station:pick.s, arriveSoc:Math.round(arrive), departSoc:Math.round(dep), mins}); chargeMin+=mins; cost+=kwh*pick.s.price;
    pos = pick.s; left = pick.rem; cur = dep;
  }
  return { distanceKm:Math.round(total), driveMin:Math.round(total/SPEED*60), chargeMin, cost:Math.round(cost), stops, ok:true };
}
