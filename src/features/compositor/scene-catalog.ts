import * as THREE from "three";

export type EnvironmentKind = "bairro" | "casa" | "cidade" | "igreja" | "cemiterio" | "muralha" | "praca" | "comercio" | "campo" | "interior";
export interface ScenePreset { id: string; name: string; category: string; kind: EnvironmentKind; seed: number; sky: number; ground: number; accent: number; }

const groups: Array<{ category: string; kind: EnvironmentKind; names: string[]; sky: number; ground: number; accent: number }> = [
 { category:"Bairros", kind:"bairro", names:["Rua das Palmeiras","Vila das Flores","Bairro das Colinas","Rua do Campo","Vila Nova","Bairro Antigo","Rua das Acácias","Conjunto das Árvores","Vila do Lago","Bairro da Estação"], sky:0x9bc9e8, ground:0x54734d, accent:0xd69a62 },
 { category:"Casas e fachadas", kind:"casa", names:["Casa térrea azul","Casa com varanda","Casa de esquina","Casa com jardim","Casa de muro baixo","Sobrado familiar","Casa de portão verde","Casa em rua estreita","Casa com garagem","Conjunto de casas"], sky:0x9bc9e8, ground:0x55724f, accent:0xd58d65 },
 { category:"Cidades", kind:"cidade", names:["Centro da cidade","Avenida movimentada","Cidade pequena","Rua comercial","Centro histórico","Bairro vertical","Cidade ao entardecer","Rua da rodoviária","Periferia urbana","Cidade chuvosa"], sky:0x87b5d4, ground:0x555b60, accent:0xb8a28a },
 { category:"Igrejas", kind:"igreja", names:["Igreja de bairro","Igreja antiga","Capela da praça","Igreja com torre","Igreja rural","Igreja de pedra","Igreja ao pôr do sol","Pátio da igreja","Igreja de vila","Catedral da cidade"], sky:0x9bc9e8, ground:0x64745d, accent:0xcab58c },
 { category:"Cemitérios", kind:"cemiterio", names:["Cemitério municipal","Cemitério antigo","Alameda das lápides","Cemitério murado","Jardim da memória","Cemitério ao entardecer","Cemitério rural","Capela do cemitério","Cemitério com ciprestes","Cemitério noturno"], sky:0x8796a2, ground:0x52634f, accent:0xaaa99c },
 { category:"Muros e muralhas", kind:"muralha", names:["Muro de pedra","Muralha medieval","Portão da cidade","Rua junto à muralha","Muro de tijolos","Fortaleza antiga","Muro com vegetação","Entrada do castelo","Muralha ao entardecer","Pátio fortificado"], sky:0x9aaec0, ground:0x68645b, accent:0x9a8067 },
 { category:"Praças e espaços públicos", kind:"praca", names:["Praça central","Praça com coreto","Parque do bairro","Praça com fonte","Largo da igreja","Praça arborizada","Parquinho infantil","Jardim público","Praça ao anoitecer","Ponto de ônibus"], sky:0x9bc9e8, ground:0x5b7954, accent:0xd6b47b },
 { category:"Comércios e serviços", kind:"comercio", names:["Mercadinho da esquina","Padaria do bairro","Loja de rua","Farmácia local","Oficina mecânica","Restaurante simples","Posto de gasolina","Pequeno mercado","Rua de lojas","Feira de bairro"], sky:0x9bc9e8, ground:0x62666a, accent:0xd89b62 },
 { category:"Áreas rurais", kind:"campo", names:["Estrada de terra","Sítio com cerca","Fazenda pequena","Vila rural","Estrada entre árvores","Casa no campo","Ponte sobre riacho","Morro gramado","Celeiro e quintal","Caminho rural"], sky:0x9bc9e8, ground:0x55774c, accent:0xa5a16b },
 { category:"Interiores", kind:"interior", names:["Sala de estar","Cozinha familiar","Quarto simples","Corredor de casa","Sala de jantar","Hall de entrada","Interior de capela","Salão comunitário","Garagem residencial","Loja por dentro"], sky:0x6e7786, ground:0x806d5a, accent:0xc49b72 },
];

export const SCENE_CATALOG: ScenePreset[] = groups.flatMap((group, groupIndex) =>
 group.names.map((name, index) => ({
  id: `scene-${groupIndex * 10 + index + 1}`, name, category: group.category, kind: group.kind,
  seed: groupIndex * 37 + index * 13 + 11, sky: group.sky, ground: group.ground,
  accent: new THREE.Color(group.accent).offsetHSL((index - 4.5) * 0.012, 0, (index % 3 - 1) * 0.035).getHex(),
 }))
);

export function getScenePreset(id: string): ScenePreset {
 return SCENE_CATALOG.find((item) => item.id === id) ?? SCENE_CATALOG[0];
}

function box(parent: THREE.Group, size: [number,number,number], position: [number,number,number], color: number, roughness=0.92) {
 const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ color, roughness }));
 mesh.position.set(...position); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function tree(parent: THREE.Group, x: number, z: number, scale: number, tint: number) {
 const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.055,.085,.48,7), new THREE.MeshStandardMaterial({color:0x70472d,roughness:1}));
 trunk.position.set(x,-.96+.24*scale,z); trunk.scale.setScalar(scale); parent.add(trunk);
 const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(.36,1),new THREE.MeshStandardMaterial({color:tint,roughness:1}));
 crown.position.set(x,-.96+.68*scale,z); crown.scale.set(.9*scale,1.15*scale,.9*scale); parent.add(crown);
}
function house(parent: THREE.Group, x: number, z: number, seed: number, accent: number) {
 const wall = [0xe0d4bd,0xc9d4d0,0xd8c1a9,0xbec9d5,0xe5d8c9][seed%5];
 const w = 1.05 + (seed%3)*.18, h = .85 + (seed%2)*.18;
 box(parent,[w,h,.68],[x,-.96+h/2,z],wall);
 const roof = new THREE.Mesh(new THREE.ConeGeometry(w*.78,.48,4),new THREE.MeshStandardMaterial({color:[0x884f3d,0x6b5147,0x9a7657][seed%3],roughness:1}));
 roof.position.set(x,-.96+h+.22,z); roof.rotation.y=Math.PI/4; parent.add(roof);
 box(parent,[.22,.43,.035],[x-.18,-.96+.215,z+.36],0x644b3c);
 for(const wx of [x+.18,x+.39]) box(parent,[.14,.18,.025],[wx,-.96+.53,z+.365],0x8cc4d5,.55);
 box(parent,[w+.12,.08,.78],[x,-.96+.05,z],accent);
}
export function buildEnvironment(presetId: string): THREE.Group {
 const p=getScenePreset(presetId), root=new THREE.Group(); root.name=`environment:${p.id}`;
 const rng=(n:number)=>{const v=Math.sin((p.seed+n)*127.1)*43758.5453;return v-Math.floor(v);};
 const ground=box(root,[40,.08,30],[0,-1.25,-2],p.ground);
 ground.material=new THREE.MeshStandardMaterial({color:p.ground,roughness:1});
 // A broad, restrained backdrop makes all presets read as complete locations.
 if(p.kind==="interior"){
  box(root,[12,5,.22],[0,1.35,-4.8],0x9b8068);
  box(root,[12,.12,9],[0,-1.12,-1],0x8b705a);
  box(root,[.12,3.8,8],[-5.8,.75,-1],0x6d5949);
  box(root,[.12,3.8,8],[5.8,.75,-1],0x6d5949);
  box(root,[1.7,.12,.85],[-1.2,-.48,-2.4],p.accent);
  box(root,[.16,1.1,.16],[-1.85,-.95,-2.4],0x594638); box(root,[.16,1.1,.16],[-.55,-.95,-2.4],0x594638);
  box(root,[1.2,.65,.12],[2.1,-.72,-3.2],0x6d8790);
 } else {
  // Road, sidewalks and a low horizon anchor the outdoor locations.
  box(root,[40,.035,2.35],[0,-1.19,.15],p.kind==="campo"?0x9a876b:0x555b60);
  box(root,[40,.09,.48],[0,-1.14,1.55],0xb7aa91);
  box(root,[40,.09,.48],[0,-1.14,-1.55],0xb7aa91);
 }
 const k=p.kind;
 if(k==="bairro"||k==="casa"||k==="cidade"||k==="comercio"||k==="campo"){
  const count=k==="cidade"?5: k==="campo"?3:4;
  for(let i=0;i<count;i++){const x=-3.8+i*1.9;house(root,x,-3.4-(i%2)*.45,p.seed+i,p.accent);}
  if(k==="comercio"){
   box(root,[1.25,.32,.08],[0,-.18,-2.98],0xf2e6c9);
   box(root,[.72,.34,.06],[0,-.5,-2.91],0x3f6f8a);
  }
  if(k==="campo"){for(let i=0;i<8;i++)box(root,[.12,.55,.12],[-4.5+i*1.25,-.9,-.15],0x8b6d48);}
  for(let i=0;i<3;i++)tree(root,-4+i*3.8,-2.15,.75+rng(i)*.25,0x39794a);
 }
 if(k==="igreja"){
  box(root,[2.3,1.65,.95],[0,-.13,-3.4],0xd8d0bd);
  box(root,[.72,2.5,.82],[0,.72,-3.45],0xc9c0ac);
  const spire=new THREE.Mesh(new THREE.ConeGeometry(.48,.85,4),new THREE.MeshStandardMaterial({color:0x66594e})); spire.position.set(0,2.38,-3.45); spire.rotation.y=Math.PI/4; root.add(spire);
  box(root,[.38,.68,.045],[0,-.63,-2.9],0x55483c);
  for(const x of [-1.55,1.55])tree(root,x,-2.8,1,0x39764a);
 }
 if(k==="cemiterio"){
  for(let i=0;i<9;i++){const x=-3.8+(i%5)*1.8,z=-3.5+Math.floor(i/5)*1.05;box(root,[.28,.42,.12],[x,-.76,z],i%2?0xb9b8ad:0x8e9995);box(root,[.07,.18,.14],[x,-.48,z],0xc8c6b9);}
  for(const x of [-4.6,4.6])box(root,[.16,1.15,7],[x,-.62,-2.3],0x777c75);
  for(const x of [-3.5,3.5])tree(root,x,-3.2,1.15,0x315c42);
 }
 if(k==="muralha"){
  box(root,[9,1.8,.5],[0,-.05,-4],0x897b6b);
  for(let i=0;i<12;i++)box(root,[.68,.25,.56],[-4.1+i*.75,.98,-4],0xa4937e);
  box(root,[1.25,1.25,.65],[0,-.3,-3.65],0x665a50);
  for(const x of [-4.5,4.5])box(root,[.65,2.6,.8],[x,.35,-4],0x786b5e);
 }
 if(k==="cidade"){
  for(let i=0;i<4;i++){
   const x=-4.2+i*2.8, h=1.7+(i%3)*.55;
   box(root,[.95,h,.72],[x,-.96+h/2,-4.35],i%2?0x8d9ca9:0x9b8d83);
   for(let row=0;row<3;row++)for(let col=0;col<2;col++)box(root,[.16,.2,.025],[x-.25+col*.42,-.75+row*.48,-3.97],0x8fc4d4,.5);
  }
 }
 if(k==="bairro"||k==="casa"){
  // Short garden walls and gates create residential frontages instead of an empty road.
  for(const x of [-4.5,4.5]){
   box(root,[1.35,.36,.16],[x,-.79,-2.75],0xb8aa91);
   for(let post=0;post<3;post++)box(root,[.09,.55,.12],[x-.58+post*.58,-.69,-2.75],0x8a765f);
  }
 }
 if(k==="comercio"){
  box(root,[1.55,.13,.12],[0,.08,-3.32],0xd9b36d);
  box(root,[1.45,.72,.07],[0,-.5,-2.96],0x477b8b);
  for(const x of [-.55,.55])box(root,[.08,.76,.08],[x,-.49,-2.88],0x6b4e3c);
 }
 if(k==="igreja"){
  // Front steps and a circular rose-window-like detail.
  for(let step=0;step<3;step++)box(root,[1.15-step*.16,.09,.34],[0,-.94+step*.09,-2.72-step*.12],0xb8ad98);
  const rose=new THREE.Mesh(new THREE.CircleGeometry(.19,20),new THREE.MeshStandardMaterial({color:0x78a9bb,roughness:.5}));
  rose.position.set(0,.53,-2.895);root.add(rose);
 }
 if(k==="cemiterio"){
  // A central pale walkway and small crosses diversify cemetery layouts.
  box(root,[.72,.035,5.4],[0,-1.13,-2.75],0xb8b3a5);
  for(let i=0;i<5;i++){
   const x=-3.8+i*1.9;
   box(root,[.06,.48,.06],[x,-.73,-4.1],0xb7b3a8);
   box(root,[.28,.06,.06],[x,-.62,-4.1],0xb7b3a8);
  }
 }
 if(k==="campo"){
  for(let i=0;i<9;i++){
   const x=-4.8+i*1.2;
   box(root,[.07,.62,.07],[x,-.9,-2.15],0x765a3d);
   if(i<8)box(root,[1.2,.06,.06],[x+.58,-.72,-2.15],0x9a8058);
  }
 }
 if(k==="interior"){
  // A back-wall window and ceiling light give the room a readable interior depth.
  box(root,[1.05,.9,.045],[3.25,.5,-4.65],0x7eb4c5,.48);
  box(root,[1.18,.09,.08],[3.25,.02,-4.6],0xe0d0b8);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),new THREE.MeshBasicMaterial({color:0xffe1a1}));
  lamp.position.set(0,2.8,-3.9);root.add(lamp);
 }
 if(k==="praca"){
  const fountain=new THREE.Mesh(new THREE.CylinderGeometry(.68,.78,.22,16),new THREE.MeshStandardMaterial({color:0x9eafb2,roughness:.45})); fountain.position.set(0,-1.02,-2.8);root.add(fountain);
  for(const x of [-4,-2,2,4])tree(root,x,-2.6,1,0x3d804a);
  box(root,[1.35,.12,.35],[0,-.72,-1.1],0x815f43);box(root,[.12,.55,.12],[-.55,-.99,-1.1],0x604a39);box(root,[.12,.55,.12],[.55,-.99,-1.1],0x604a39);
 }
 // Small seed-driven set dressing differentiates every variation without heavy assets.
 const variant=p.seed%10;
 if(k!=="interior" && k!=="muralha"){
  if(variant%3===0){
   for(const x of [-4.9,4.9]){box(root,[.07,1.35,.07],[x,-.55,-2.3],0x514b43);box(root,[.48,.07,.48],[x,-.18,-2.3],0xe2c16f);}
  } else if(variant%3===1){
   box(root,[1.15,.12,.34],[-2.4,-.72,-1.75],0x805b42);
   for(const x of [-2.85,-1.95])box(root,[.09,.42,.09],[x,-.96,-1.75],0x604a39);
  } else {
   for(const x of [-4.2,-3.55,3.55,4.2])box(root,[.22,.32,.22],[x,-.98,-1.9],variant%2?0x9caa75:0x9d8c70);
  }
 }
 if(k==="interior"){
  const furnitureColor=[0x6d5142,0x526b78,0x7b684d,0x6d6b7e][variant%4];
  if(variant%4===0){box(root,[1.9,.55,.72],[-1.45,-.82,-2.6],furnitureColor);box(root,[1.9,.12,.72],[-1.45,-.49,-2.6],0x9a8068);}
  else if(variant%4===1){box(root,[1.5,.12,.85],[1.4,-.58,-2.7],furnitureColor);for(const x of [.8,2])box(root,[.1,.6,.1],[x,-.91,-2.7],0x594638);}
  else if(variant%4===2){box(root,[.85,.85,.12],[-2,-.55,-2.7],furnitureColor);box(root,[.9,.08,.9],[-2,-.98,-2.7],0x75543d);}
  else {box(root,[2.2,.72,.62],[1.5,-.85,-2.8],furnitureColor);box(root,[2.2,.12,.62],[1.5,-.43,-2.8],0x9d8065);}
 }
 return root;
}
