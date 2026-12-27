import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export function NightClouds({ landscape = false } = {}) {
  const host = useRef(null);
  useEffect(() => {
    const container = host.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); }
    catch { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setClearColor(0, 0);
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        landscapeSky: { value: landscape ? 1 : 0 },
        horizon: { value: .24 },
        horizonSlope: { value: .075 },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 uvPosition; void main(){uvPosition=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
        varying vec2 uvPosition;
        uniform float landscapeSky;
        uniform float horizon;
        uniform float horizonSlope;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
        float fbm(vec2 p){float n=0.,a=.5;for(int i=0;i<5;i++){n+=a*noise(p);p=p*2.03+vec2(1.3,4.1);a*=.5;}return n;}
        void main(){
          vec2 p=uvPosition;
          if(landscapeSky>.5){
            float above=p.y-horizon-horizonSlope*p.x;
            vec2 warp=vec2(fbm(p*vec2(3.,5.)+2.),fbm(p*vec2(4.,7.)-3.));
            vec2 q=p*vec2(4.8,13.)+warp*.8;
            float body=fbm(q+vec2(1.,2.));
            float detail=fbm(p*vec2(13.,37.)+warp);
            float bank=exp(-pow((above-.065)/.085,2.));
            float lifted=exp(-pow((above-.22-.035*sin(p.x*5.))/.08,2.));
            float low=smoothstep(.28,.66,body)*bank;
            float high=smoothstep(.4,.69,fbm(q*vec2(.85,1.3)-5.))*lifted;
            float wisps=smoothstep(.44,.7,detail)*bank*.13;
            float haze=exp(-pow(above/.052,2.))*.13;
            float moonlight=exp(-length((p-vec2(.8,horizon+.18))*vec2(.85,1.4))*1.8);
            float edge=fbm(q+vec2(0.,.3));
            vec3 color=mix(vec3(.18,.29,.44),vec3(.55,.66,.78),clamp(edge*.65+moonlight*.43,0.,1.));
            gl_FragColor=vec4(color,min(.72,low*.72+high*.4+wisps+haze));
            return;
          }
          float cloud=fbm(vec2(p.x*5.+2.,p.y*15.-3.));
          cloud=smoothstep(.45,.72,cloud);
          float layer=exp(-pow((p.y-.69)/.13,2.))*.65+exp(-pow((p.y-.4)/.085,2.))*.5;
          float light=exp(-length((p-vec2(.8,.45))*vec2(1.,1.3))*2.);
          vec3 color=mix(vec3(.28,.4,.57),vec3(.58,.68,.78),light);
          gl_FragColor=vec4(color,cloud*layer*.5);
        }`
    });
    scene.add(new THREE.Mesh(geometry, material));
    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      const phone = matchMedia('(max-width:760px)').matches;
      material.uniforms.horizon.value = phone ? .51 : .24;
      material.uniforms.horizonSlope.value = phone ? .012 : .075;
      if (width && height) { renderer.setSize(width, height); renderer.render(scene, camera); }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container); resize();
    return () => { observer.disconnect(); geometry.dispose(); material.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); };
  }, [landscape]);
  return <div className="night-clouds" ref={host} />;
}
