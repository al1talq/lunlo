import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export function Landscape() {
  const host = useRef(null);
  useEffect(() => {
    const container = host.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); }
    catch { container.classList.add('landscape-fallback'); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#29485c', .021);
    const camera = new THREE.PerspectiveCamera(43, 1, .1, 100);
    camera.position.set(0, 3.8, 13);
    camera.lookAt(0, .1, -15);
    scene.add(new THREE.HemisphereLight(0xc3ddff, 0x1b3011, 1.8));
    const moonlight = new THREE.DirectionalLight(0xd0e3ff, 2.5);
    moonlight.position.set(8, 12, -12);
    scene.add(moonlight);
    const terrainHeight = (x, z) => -1.5 + x * .052 + .7 * Math.sin(x * .105 + z * .085) + .42 * Math.cos(z * .135 - x * .06);
    const ground = new THREE.PlaneGeometry(94, 78, 160, 160);
    ground.rotateX(-Math.PI / 2);
    const positions = ground.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), z = positions.getZ(i) - 24;
      positions.setXYZ(i, x, terrainHeight(x, z), z);
    }
    ground.computeVertexNormals();
    const groundMaterial = new THREE.MeshStandardMaterial({ color: '#244523', roughness: 1 });
    scene.add(new THREE.Mesh(ground, groundMaterial));
    const base = new THREE.PlaneGeometry(1, 1, 1, 5);
    base.translate(0, .5, 0);
    const grass = new THREE.InstancedBufferGeometry();
    grass.index = base.index;
    grass.attributes.position = base.attributes.position;
    grass.attributes.uv = base.attributes.uv;
    let seed = 710;
    const random = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
    const offsets = [], shapes = [], turns = [];
    const columns = 350, rows = 195;
    for (let zIndex = 0; zIndex < rows; zIndex++) {
      for (let xIndex = 0; xIndex < columns; xIndex++) {
        const x = (xIndex + random()) / columns * 90 - 45;
        const z = (zIndex + random()) / rows * 72 - 59;
        offsets.push(x, terrainHeight(x, z) - .018, z);
        shapes.push(.045 + random() * .06, .25 + random() * .5, random());
        turns.push(random() * Math.PI * 2);
      }
    }
    grass.setAttribute('offset', new THREE.InstancedBufferAttribute(new Float32Array(offsets), 3));
    grass.setAttribute('shape', new THREE.InstancedBufferAttribute(new Float32Array(shapes), 3));
    grass.setAttribute('turn', new THREE.InstancedBufferAttribute(new Float32Array(turns), 1));
    grass.instanceCount = offsets.length / 3;
    const uniforms = { time: { value: 0 }, breeze: { value: 1 }, touch: { value: new THREE.Vector2(100, 100) } };
    const grassMaterial = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.DoubleSide,
      vertexShader: `
        attribute vec3 offset;
        attribute vec3 shape;
        attribute float turn;
        uniform float time;
        uniform float breeze;
        uniform vec2 touch;
        varying float height;
        varying float variation;
        varying float distanceFromCamera;
        void main() {
          float t = uv.y;
          float gust = sin(time * 1.05 + offset.x * .31 + offset.z * .18) * .19 + sin(time * 1.8 + offset.x * .65) * .065;
          float nearTouch = exp(-length(offset.xz - touch) * 1.7);
          float bend = t * t * (shape.y * .32 + gust * breeze + nearTouch * .45);
          float localX = position.x * shape.x * (1.0 - pow(t, 1.6) * .98);
          vec3 p = vec3(localX * cos(turn) + bend, t * shape.y - bend * .12, localX * sin(turn) + t * t * shape.y * .16);
          vec4 viewPosition = modelViewMatrix * vec4(p + offset, 1.0);
          gl_Position = projectionMatrix * viewPosition;
          height = t;
          variation = shape.z;
          distanceFromCamera = -viewPosition.z;
        }`,
      fragmentShader: `
        varying float height;
        varying float variation;
        varying float distanceFromCamera;
        void main() {
          vec3 root = vec3(.024, .064, .013);
          vec3 middle = mix(vec3(.075, .19, .027), vec3(.18, .31, .047), variation);
          vec3 tip = mix(vec3(.25, .39, .09), vec3(.42, .51, .19), variation);
          vec3 color = mix(root, middle, smoothstep(0., .5, height));
          color = mix(color, tip, smoothstep(.4, 1., height) * .65);
          float fog = 1. - exp(-pow(distanceFromCamera * .023, 2.));
          color = mix(color, vec3(.022, .054, .078), fog);
          gl_FragColor = vec4(color, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const blades = new THREE.Mesh(grass, grassMaterial);
    blades.frustumCulled = false;
    scene.add(blades);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true, frame = 0, elapsed = 0, previous = 0;
    const updateMotion = () => { uniforms.breeze.value = motion.matches ? 0 : 1; };
    motion.addEventListener('change', updateMotion);
    updateMotion();
    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.position.x = width < 761 ? 5 : 0;
      camera.lookAt(width < 761 ? 5 : 0, .1, -15);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    intersection.observe(container);
    const render = now => {
      frame = requestAnimationFrame(render);
      const dt = Math.min((now - previous) / 1000, .05);
      previous = now;
      if (!visible || document.hidden) return;
      if (!motion.matches) elapsed += dt;
      uniforms.time.value = elapsed;
      renderer.domElement.dataset.windTime = elapsed.toFixed(2);
      renderer.render(scene, camera);
    };
    const pointer = event => {
      const rect = container.getBoundingClientRect();
      uniforms.touch.value.set((event.clientX - rect.left) / rect.width * 35 - 17.5, 6);
    };
    container.closest('.hero')?.addEventListener('pointermove', pointer);
    resize();
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect(); intersection.disconnect();
      motion.removeEventListener('change', updateMotion);
      container.closest('.hero')?.removeEventListener('pointermove', pointer);
      ground.dispose(); groundMaterial.dispose(); base.dispose(); grass.dispose(); grassMaterial.dispose();
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);
  return <div ref={host} className="landscape" aria-hidden="true" />;
}
