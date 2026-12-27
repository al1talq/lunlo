import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export function Moon({ renderScale = 2, composition = 'full' } = {}) {
  const host = useRef(null);
  useEffect(() => {
    const container = host.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); }
    catch { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio * renderScale, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = composition !== 'full'
      ? new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100)
      : new THREE.PerspectiveCamera(32, 1, .1, 100);
    camera.position.set(0, 0, 7.5);
    const world = new THREE.Group();
    if (composition === 'corner') world.rotation.set(-.65, 0, -.15);
    scene.add(world);
    const ambient = new THREE.HemisphereLight(0xf8fdff, 0x34607b, 1.7);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 3.8);
    key.position.set(-4, 5, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x54c9f3, 3.5);
    rim.position.set(4, -1, -1);
    scene.add(rim);
    const craters = [];
    let seed = 249;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    craters.push({v:new THREE.Vector3(-.48,.38,.79).normalize(),r:.25,d:.09});
    craters.push({v:new THREE.Vector3(.29,-.27,.92).normalize(),r:.19,d:.075});
    craters.push({v:new THREE.Vector3(.56,.42,.7).normalize(),r:.12,d:.045});
    for (let i=0;i<35;i++) {
      const y=random()*2-1, a=random()*Math.PI*2, s=Math.sqrt(1-y*y);
      const v=new THREE.Vector3(s*Math.cos(a),y,s*Math.sin(a));
      const r=.055+random()*.13;
      if(craters.every(c=>v.angleTo(c.v)>c.r+r+.04))craters.push({v,r,d:r*.36});
    }
    const geometry = new THREE.SphereGeometry(1.57, 224, 160);
    const positions=geometry.attributes.position;
    const colors=[];
    const v=new THREE.Vector3();
    for(let i=0;i<positions.count;i++) {
      v.fromBufferAttribute(positions,i).normalize();
      let displacement=.005*Math.sin(v.x*14+v.y*10)*Math.cos(v.z*16), shade=1;
      for(const c of craters){const a=Math.acos(THREE.MathUtils.clamp(v.dot(c.v),-1,1));const t=a/c.r;if(t<1.4){displacement+=.025*Math.exp(-Math.pow((t-1)/.14,2));if(t<1){displacement-=c.d*Math.pow(1-t*t,2);shade-=.045*(1-t);}}}
      positions.setXYZ(i,v.x*(1.57+displacement),v.y*(1.57+displacement),v.z*(1.57+displacement));
      const color=new THREE.Color('#b4cddd').multiplyScalar(shade);colors.push(color.r,color.g,color.b);
    }
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const material=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.48,metalness:.06,clearcoat:.3,clearcoatRoughness:.35});
    const moon=new THREE.Mesh(geometry,material);
    world.add(moon);
    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height);
      if (composition === 'corner') {
        const visibleWidth = 1.57 / 1.08;
        camera.left = -visibleWidth * 1.08;
        camera.right = camera.left + visibleWidth;
        camera.top = 1.59;
        camera.bottom = camera.top - visibleWidth * height / width;
      } else if (composition === 'horizon') {
        const radius = (width * width / 4 + height * height) / (2 * height);
        const visibleWidth = 1.57 * width / radius;
        camera.left = -visibleWidth / 2;
        camera.right = visibleWidth / 2;
        camera.top = 1.59;
        camera.bottom = camera.top - visibleWidth * height / width;
      } else {
        camera.aspect = width / height;
      }
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      container.dataset.rendered = 'true';
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    return () => {
      observer.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      delete container.dataset.rendered;
    };
  }, [renderScale, composition]);
  return <div className="moon-experience" aria-hidden="true"><div ref={host} className="moon-canvas"><img className="moon-static-fallback" src="/moon-smooth.png" alt="" /></div></div>;
}
