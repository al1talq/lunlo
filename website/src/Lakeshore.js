import * as THREE from 'three';

export const waterLevel = -1.9;
export const shoreline = z => 1.5 + .16 * (z + 18) + 1.1 * Math.sin(z * .09 + .7);

export function createLakeshore(scene, terrainHeight, clock) {
  const geometry = new THREE.PlaneGeometry(94, 78, 72, 72);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, waterLevel, -24);
  const material = new THREE.ShaderMaterial({
    uniforms: { time: clock, reflectionRay: { value: new THREE.Vector2(.66, 0) } },
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float time;
      uniform vec2 reflectionRay;
      varying vec3 world;
      varying float distanceFromCamera;
      void main() {
        vec3 p = position;
        p.y += sin(p.x * 1.8 + p.z * 1.2 + time * .65) * .018;
        world = p;
        vec4 viewPosition = modelViewMatrix * vec4(p, 1.);
        distanceFromCamera = -viewPosition.z;
        gl_Position = projectionMatrix * viewPosition;
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec2 reflectionRay;
      varying vec3 world;
      varying float distanceFromCamera;
      void main() {
        float bank = 1.5 + .16 * (world.z + 18.) + 1.1 * sin(world.z * .09 + .7);
        if (world.x < bank) discard;
        float depth = clamp((world.z + 50.) / 62., 0., 1.);
        float wave = sin(world.z * 5.8 + sin(world.x * 2.4 + time * .2) * 1.4 - time * .55);
        float facets = sin(floor(world.x * 2.) * 1.7 + floor(world.z * 3.) * .8);
        vec3 color = mix(vec3(.035, .095, .155), vec3(.012, .045, .09), depth);
        color += vec3(.008, .014, .02) * (wave + facets * .3);
        float center = reflectionRay.y + (13.75 - world.z) * reflectionRay.x;
        float spread = mix(.3, 1.65, depth);
        float column = exp(-pow((world.x - center) / spread, 2.));
        float ripple = sin(world.z * 20. + sin(world.x * 8. + time * .4) * 2. - time * 1.2);
        float flecks = pow(max(0., ripple), 10.) * (.45 + .55 * sin(world.x * 19. + world.z * 3.));
        color += vec3(.4, .58, .7) * column * (.065 + flecks * .9);
        float edge = 1. - smoothstep(0., .2, world.x - bank);
        color += vec3(.018, .026, .025) * edge;
        float fog = 1. - exp(-pow(distanceFromCamera * .023, 2.));
        color = mix(color, vec3(.022, .054, .078), fog);
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const water = new THREE.Mesh(geometry, material);
  water.name = 'Moonlit lake';
  scene.add(water);

  const boat = new THREE.Group();
  boat.name = 'Wooden rowboat at the shore';
  const wood = new THREE.MeshStandardMaterial({ color: '#9a7350', roughness: .9, flatShading: true });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#493428', roughness: 1, flatShading: true });
  const rimWood = new THREE.MeshStandardMaterial({ color: '#c8a270', roughness: .85, flatShading: true });
  const outline = [[-1.15, 0], [-.7, -.48], [.75, -.44], [1.3, 0], [.75, .44], [-.7, .48]];
  const hullVertices = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const topA = [a[0], .3, a[1]], topB = [b[0], .3, b[1]];
    const bottomA = [a[0] * .78, -.12, a[1] * .58], bottomB = [b[0] * .78, -.12, b[1] * .58];
    hullVertices.push(...topA, ...bottomA, ...topB, ...topB, ...bottomA, ...bottomB);
    hullVertices.push(...topB, ...bottomA, ...topA, ...bottomB, ...bottomA, ...topB);
    const start = new THREE.Vector3(...topA), end = new THREE.Vector3(...topB);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(.032, .032, start.distanceTo(end), 5), rimWood);
    rail.position.copy(start.clone().add(end).multiplyScalar(.5));
    rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize());
    boat.add(rail);
  }
  const hullGeometry = new THREE.BufferGeometry();
  hullGeometry.setAttribute('position', new THREE.Float32BufferAttribute(hullVertices, 3));
  hullGeometry.computeVertexNormals();
  boat.add(new THREE.Mesh(hullGeometry, wood));
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.65, .06, .52), darkWood);
  floor.position.y = -.04;
  boat.add(floor);
  for (const x of [-.48, .45]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(.18, .07, .79), rimWood);
    seat.position.set(x, .2, 0);
    boat.add(seat);
  }
  const oar = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 2.1, 6), rimWood);
  shaft.rotation.z = Math.PI / 2;
  oar.add(shaft);
  const paddle = new THREE.Mesh(new THREE.BoxGeometry(.42, .035, .17), wood);
  paddle.position.x = 1.18;
  oar.add(paddle);
  oar.position.set(.1, .35, .1);
  oar.rotation.y = .65;
  boat.add(oar);
  const boatZ = -5, boatX = shoreline(boatZ) + .08;
  boat.position.set(boatX, Math.max(terrainHeight(boatX, boatZ) + .2, waterLevel + .2), boatZ);
  boat.rotation.set(.025, -.4, -.06);
  scene.add(boat);
  return { resize: (width, height) => {
    const ndcX = width < 761 ? .08 : width <= 1100 ? .4 : .61;
    material.uniforms.reflectionRay.value.set(ndcX * Math.tan(THREE.MathUtils.degToRad(43 / 2)) * width / height, width < 761 ? 5 : 0);
  }, dispose: () => {
    geometry.dispose(); material.dispose();
    boat.traverse(node => { if (node.geometry) node.geometry.dispose(); });
    wood.dispose(); darkWood.dispose(); rimWood.dispose();
  } };
}
