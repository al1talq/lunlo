// Offline asset build. Run with Playwright available in NODE_PATH and Chrome installed.
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { Buffer } from 'node:buffer';
import { URL, fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const land = createRequire(import.meta.url)('./land-110m.json');
const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage();
  await page.route('http://render.local/**', route => {
    const name = route.request().url().split('/').pop();
    if (!name) return route.fulfill({contentType:'text/html',body:'<html></html>'});
    return route.fulfill({contentType:'text/javascript',path:fileURLToPath(new URL('../node_modules/three/build/' + name,import.meta.url))});
  });
  await page.goto('http://render.local/');
  for (const planet of ['earth','saturn','mars','neptune','jupiter']) {
    const { png, webp } = await page.evaluate(async ({name, map}) => {
      const T = await import('/three.module.js');
      const renderer = new T.WebGLRenderer({ alpha:true, antialias:true, preserveDrawingBuffer:true });
      renderer.setSize(1280,1280);
      renderer.shadowMap.enabled = name === 'saturn';
      renderer.shadowMap.type = T.PCFShadowMap;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      const scene = new T.Scene();
      const edge = name === 'saturn' ? 1.82 : 1.09;
      const camera = new T.OrthographicCamera(-edge,edge,edge,-edge,.1,25);
      camera.position.z = 7;
      const group = new T.Group();
      scene.add(group);
      group.rotation.z = {earth:-.21,jupiter:-.18,neptune:.29,saturn:.36}[name] ?? .12;
      group.rotation.x = name === 'saturn' ? .32 : .11;
      const light = (color, strength, x,y,z) => {
        const l = new T.DirectionalLight(color,strength);
        l.position.set(x,y,z);
        if (z > 0 && name === 'saturn') {
          l.castShadow = true;
          l.shadow.mapSize.set(2048,2048);
          Object.assign(l.shadow.camera,{left:-2,right:2,top:2,bottom:-2});
          l.shadow.normalBias=.006;
          l.shadow.radius=5;
        }
        scene.add(l);
      };
      // Match the studio setup and satin surface in src/Moon.jsx.
      const warm = ['saturn','mars','jupiter'].includes(name);
      scene.add(new T.HemisphereLight(0xf8fdff,warm?0x764e48:0x34607b,1.16));
      light(0xfffbf4,3.45,-4,5,4.1);
      light(warm?0xffba8b:0x60caf5,2.7,4,-.7,-2);
      light(0xe9f3ff,1.4,-1,3,-3);
      const geometry = new T.SphereGeometry(1,640,400);
      const pos = geometry.attributes.position;
      const colors = [];
      const v = new T.Vector3();
      const color = new T.Color();
      const blend = (a,b,t) => color.set(a).lerp(new T.Color(b),t);
      const smooth = (t,lo,hi) => T.MathUtils.smoothstep(t,lo,hi);
      // A softened land mask from Natural Earth (see land-110m.LICENSE.txt).
      function coastlines() {
        const canvas = new globalThis.OffscreenCanvas(2048,1024);
        const ctx = canvas.getContext('2d');
        const {scale,translate} = map.transform;
        const arcs = map.arcs.map(arc => {
          let x=0,y=0;
          return arc.map(([dx,dy]) => [
            (180+translate[0]+(x+=dx)*scale[0])*2048/360,
            (90-translate[1]-(y+=dy)*scale[1])*1024/180
          ]);
        });
        ctx.fillStyle='white';
        for (const polygon of map.objects.land.geometries[0].arcs) {
          ctx.beginPath();
          for (const ring of polygon) {
            const points=ring.flatMap(id=>id<0 ? arcs[~id].slice().reverse() : arcs[id]);
            ctx.moveTo(...points[0]);
            for (const pt of points) ctx.lineTo(...pt);
            ctx.closePath();
          }
          ctx.fill('evenodd');
        }
        const mask=new globalThis.OffscreenCanvas(2048,1024).getContext('2d');
        mask.filter='blur(7px)';
        mask.drawImage(canvas,0,0);
        const pixels=mask.getImageData(0,0,2048,1024).data;
        return (x,y,z) => {
          const u=Math.floor((Math.atan2(x,z)/(2*Math.PI)+1.37)%1*2048);
          const v=Math.min(1023,Math.floor((.5-Math.asin(y)/Math.PI)*1024));
          return pixels[4*(v*2048+u)+3]/255;
        };
      }
      const sample = map && coastlines();
      const waves = (x,y,z) => Math.sin(6*x+2*y+Math.cos(5*z))*.52
        +Math.cos(13*y-5*z+Math.sin(7*x))*.29+Math.sin(28*z+15*y+4*x)*.13
        +Math.sin(31*x+46*y-7*z)*.06;
      const basins = [[-.51,.21,.86,.19],[.21,-.4,.87,.27],[.57,.4,.67,.12],[-.25,.52,.79,.09],[-.62,-.64,.5,.14],[.85,-.15,.5,.09],[.12,.81,.57,.12]]
        .map(([x,y,z,r]) => ({center:new T.Vector3(x,y,z).normalize(),r}));
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i).normalize();
        const {x,y,z}=v;
        const w=waves(x,y,z);
        let height=.001*w;
        const lat = y + .018*w;
        if (name==='earth') {
          const land = sample(x,y,z);
          const coast = smooth(land,.27,.7);
          const ice = smooth(Math.abs(lat+.028*w),.87,.96);
          height += .009*coast+.004*ice;
          blend('#1869b3','#2fc3d4',.22+.65*land+.12*w)
            .lerp(new T.Color('#54bc8b').lerp(new T.Color('#a9d88c'),.35+.3*w),coast)
            .lerp(new T.Color('#e3f9ff'),ice);
          const currents = .5*Math.sin(14*y+4*x+1.7*w)+.27*Math.cos(10*x-5*z)
            +.23*Math.sin(23*y-6*x+3*w);
          const cloud = smooth(currents,.45,.74);
          color.lerp(new T.Color('#f3fcff'),.5*cloud);
          height += .002*cloud;
        } else if (name==='mars') {
          const field = Math.sin(4*x+3*y)*Math.cos(6*z+2*x);
          blend('#ba4027','#ff9861',.52+.23*field+.23*w)
            .lerp(new T.Color('#ffe5d5'),smooth(lat+.035*w,.89,.95));
          height+=.002*w;
          for(const {center,r} of basins){
            const t=v.angleTo(center)/r;
            if(t<1.5){
              height+=.012*Math.exp(-(((t-1)/.17)**2));
              color.multiplyScalar(.76+.24*smooth(t,.3,1));
              if(t<1) height-=r*.25*(1-t*t)**2;
            }
          }
        } else if(name==='saturn') {
          const stripe=.48+.23*Math.cos(16*lat)+.17*Math.cos(29*lat)+.07*Math.sin(66*lat);
          blend('#cc8448','#ffe1a4',stripe);
        } else if(name==='jupiter') {
          const dx=(x-.31)/.22,dy=(y+.27)/.122;
          const d = Math.hypot(dx,dy);
          const flow=lat+.048*waves(x,y*2,z)+.09*dy*Math.exp(-.41*d*d);
          const stripe=.53+.32*Math.cos(13*flow)+.13*Math.sin(34*flow)+.075*Math.sin(84*flow);
          const swirl=Math.cos(15*d+1.7*Math.atan2(dy,dx));
          blend('#ae4832','#ffe1bc',stripe).lerp(new T.Color('#ffd3a2'),1-smooth(d,1,1.52))
            .lerp(new T.Color('#bb4424'),(1-smooth(d,.66,1.14))*(.83+.12*swirl));
          height+=.002*stripe;
        } else {
          const d=Math.hypot((x+.36)/.19,(y+.21)/.085);
          const flow=lat+.036*w+.04*Math.exp(-d*d);
          const band=Math.sin(12*flow+.48*Math.cos(4*x+lat));
          blend('#153ca0','#69b5ff',.42+.17*band+.28*y+.08*Math.sin(32*flow))
            .lerp(new T.Color('#153281'),.65*(1-smooth(d,.56,1.18)));
          const streak = (1-smooth(Math.abs(flow-.19),.002,.039))*smooth(x,-.85,.15);
          color.lerp(new T.Color('#d4f6ff'),.53*streak+.16*smooth(waves(x,3*y,z),.45,.9));
        }
        v.multiplyScalar(1+height);
        pos.setXYZ(i,v.x,v.y,v.z);
        colors.push(color.r,color.g,color.b);
      }
      geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geometry.computeVertexNormals();
      const material=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.48,metalness:.06,clearcoat:.3,clearcoatRoughness:.35});
      const globe = new T.Mesh(geometry,material);
      globe.castShadow=globe.receiveShadow=true;
      group.add(globe);
      if(name==='saturn') {
        for(const [radius,width,tint] of [[1.18,.042,0xd3985a],[1.36,.135,0xf0c58a],[1.55,.027,0xcd9458],[1.68,.087,0xffdbab]]) {
          const ring=new T.Mesh(new T.TorusGeometry(radius,width,48,256),
            new T.MeshPhysicalMaterial({color:tint,roughness:.62,clearcoat:.1}));
          ring.castShadow=ring.receiveShadow=true;
          ring.rotation.x=-Math.PI/2;
          ring.scale.z=.14;
          group.add(ring);
        }
      }
      renderer.render(scene,camera);
      const result={png:renderer.domElement.toDataURL(),webp:renderer.domElement.toDataURL('image/webp',.94)};
      renderer.dispose();
      renderer.forceContextLoss();
      return result;
    },{name:planet,map:planet==='earth'?land:null});
    await writeFile(new URL('../public/planets/'+planet+'.png',import.meta.url),Buffer.from(png.split(',')[1],'base64'));
    await writeFile(new URL('../public/planets/'+planet+'.webp',import.meta.url),Buffer.from(webp.split(',')[1],'base64'));
  }
} finally { await browser.close(); }
