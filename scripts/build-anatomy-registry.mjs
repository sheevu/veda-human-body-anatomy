import fs from 'node:fs';
import {curatedRegion,regions} from '../src/anatomy-regions.js';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas/manifest.json')),supplement=JSON.parse(fs.readFileSync('public/models/atlas/supplement/manifest.json'));
const curves=JSON.parse(fs.readFileSync('public/models/atlas/curves/manifest.json'));
const parts=[...atlas.parts,...supplement.parts,...curves.parts],byId=Object.fromEntries(parts.map(p=>[p.id,curatedRegion(p)])),groups=Object.fromEntries(Object.keys(regions).map(r=>[r,parts.filter(p=>byId[p.id]===r).map(p=>p.id)]));
for(const [r,ids] of Object.entries(groups))if(!ids.length)throw Error(`Missing region ${r}`);
fs.writeFileSync('src/anatomy-registry.json',JSON.stringify({version:1,byId,groups},null,2));
console.log(Object.fromEntries(Object.entries(groups).map(([r,ids])=>[r,ids.length])));
