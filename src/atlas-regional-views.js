// Spatial presets use the normalized Z-Anatomy coordinate system (Y up).
// Centers select regional structures; long vessels remain whole named structures.
export const regionalViews = [
 {id:'full',name:'Full body',hi:'पूरा शरीर'},
 {id:'head',name:'Head & neck',hi:'सिर और गर्दन'},
 {id:'chest',name:'Chest & ribs',hi:'छाती और पसलियां'},
 {id:'abdomen',name:'Abdomen',hi:'पेट'},
 {id:'arm',name:'Left arm & hand',hi:'बायां हाथ'},
 {id:'leg',name:'Right leg & foot',hi:'दायां पैर'},
];
export function inRegionalView(part,region) {
 const [x,y]=part.center;
 if(region==='full')return true;
 if(region==='head')return y>1.35;
 if(region==='chest')return y>.35&&y<=1.35&&Math.abs(x)<.48;
 if(region==='abdomen')return y>-.55&&y<=.35&&Math.abs(x)<.48;
 if(region==='arm')return x>.45&&y>-.95&&y<1.45;
 if(region==='leg')return x<-.06&&y<-.55;
 return false;
}
