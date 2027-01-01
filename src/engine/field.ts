import * as THREE from "three";
import { NOISE_SIZE, type TerrainData } from "./height";

export const SUN = new THREE.Vector3(0.2, 0.024, -1).normalize();

/** Runs the height field off the main thread. Falls back to inline if workers are blocked. */
export function loadTerrain(size: number, seg: number): Promise<TerrainData> {
  const inline = () => import("./height").then((m) => m.buildTerrain(size, seg));
  return new Promise<TerrainData>((resolve, reject) => {
    const w = new Worker(new URL("./terrain.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<TerrainData>) => {
      resolve(e.data);
      w.terminate();
    };
    w.onerror = (e) => {
      reject(e);
      w.terminate();
    };
    w.postMessage({ size, seg });
  }).catch(inline);
}

export function makeNoise(data: TerrainData) {
  const t = new THREE.DataTexture(data.noise, NOISE_SIZE, NOISE_SIZE);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function makeTerrain(data: TerrainData, noise: THREE.Texture) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(data.position, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(data.normal, 3));
  geo.setAttribute("aSmooth", new THREE.BufferAttribute(data.smooth, 1));
  geo.setIndex(new THREE.BufferAttribute(data.index, 1));
  const uniforms = {
    uSun: { value: SUN }, uNoise: { value: noise }, uContour: { value: 0 }, uDay: { value: 0 }, uFog: { value: 0.0105 },
    uCenter: { value: new THREE.Vector2() }, uRadius: { value: 400 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aSmooth;
      varying vec3 vW; varying vec3 vN; varying float vH;
      void main(){ vW = position; vN = normal; vH = aSmooth; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: /* glsl */ `
      varying vec3 vW; varying vec3 vN; varying float vH;
      uniform vec3 uSun; uniform sampler2D uNoise; uniform float uContour, uDay, uFog, uRadius; uniform vec2 uCenter;
      float line(float v, float w){ float d=fwidth(v); float f=abs(fract(v-.5)-.5); return (1.-smoothstep(d*(w-.5),d*(w+.7),f))*smoothstep(.55,.2,d); }
      vec3 ground(float dist, vec3 V){
        vec2 broad = texture2D(uNoise, vW.xz*.0061).rg;
        vec2 fine = texture2D(uNoise, mat2(.8,-.6,.6,.8)*vW.xz*.034).rg;
        vec3 N = normalize(vN + vec3(fine.x-.5, 0., fine.y-.5)*.75*smoothstep(170.,15.,dist));
        float slope = 1.-vN.y;
        float strata = texture2D(uNoise, vec2(vW.y*.02 + broad.x*.05, .37)).r;
        vec3 rock = mix(vec3(.05,.056,.075), vec3(.15,.15,.165), strata);
        vec3 scrub = mix(vec3(.04,.05,.058), vec3(.1,.105,.102), broad.y);
        vec3 alb = mix(scrub, rock, smoothstep(.1,.4,slope)) * (.6+.8*fine.x);
        vec3 sunC = mix(vec3(2.1,.92,.27), vec3(3.1,1.7,.75), uDay);
        float nl = max(dot(N, normalize(uSun + vec3(0.,.16,0.))),0.);
        float wrap = dot(N,uSun)*.5+.5; wrap *= wrap;
        vec3 sky = mix(vec3(.1,.18,.4), vec3(.17,.27,.5), uDay) * (.5+.5*N.y);
        vec3 col = alb*(sunC*(nl*1.7+wrap*.16) + sky*1.25);
        float sd = max(dot(normalize(V.xz), normalize(uSun.xz)),0.);
        float s2=sd*sd, s4=s2*s2, s16=s4*s4*s4*s4;
        vec3 fogC = mix(vec3(.013,.032,.088), vec3(.46,.2,.055), s16*.72);
        fogC = mix(fogC, fogC*1.2+vec3(.008,.016,.03), uDay);
        float f = 1.-exp(-dist*uFog*(.5+1.15*exp(-max(vW.y,0.)*.085)));
        return mix(col, fogC, f);
      }
      vec3 chart(float dist){
        float hill = .5+.5*dot(normalize(vN), normalize(vec3(-.55,.6,-.45)));
        vec3 map = mix(vec3(.006,.014,.038), vec3(.03,.062,.135), hill*hill) * (.7+vW.y*.018);
        float far = smoothstep(290.,80.,dist);
        map += vec3(.16,.26,.46)*line(vH*.5,.6)*.45*far + vec3(.36,.5,.76)*line(vH*.1,1.)*.6*far;
        return mix(vec3(.006,.011,.026), map, smoothstep(uRadius, uRadius*.45, length(vW.xz-uCenter)));
      }
      void main(){
        vec3 V = vW - cameraPosition; float dist = length(V);
        vec3 col = uContour < .999 ? ground(dist, V) : vec3(0.);
        if(uContour > .001) col = mix(col, chart(dist), uContour);
        gl_FragColor = vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return { mesh, uniforms };
}

/** Drawn after the terrain, so only the visible part of the sky is shaded. */
export function makeSky(noise: THREE.Texture) {
  const uniforms = { uSun: { value: SUN }, uNoise: { value: noise }, uContour: { value: 0 }, uDay: { value: 0 }, uTime: { value: 0 } };
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(900, 48, 32),
    new THREE.ShaderMaterial({
      uniforms, side: THREE.BackSide, depthWrite: false,
      vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
      fragmentShader: /* glsl */ `
        varying vec3 vD; uniform vec3 uSun; uniform sampler2D uNoise; uniform float uContour,uDay,uTime;
        float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        void main(){
          vec3 d = normalize(vD); float y = max(d.y,0.);
          float az = max(dot(normalize(d.xz), normalize(uSun.xz)),0.);
          float a2=az*az, a4=a2*a2, a8=a4*a4;
          vec3 zen = mix(vec3(.0035,.008,.024), vec3(.01,.028,.085), uDay);
          vec3 mid = mix(vec3(.009,.034,.112), vec3(.02,.065,.19), uDay);
          vec3 col = mix(mid, zen, smoothstep(0.,.5,y));
          // navy gives way to amber by mixing, not adding, which keeps the blend from turning pink
          float glow = exp(-y*mix(9.,6.5,uDay))*mix(a4,a8,.55);
          col = mix(col, vec3(.2,.115,.075), min(1.,glow*.95));
          col = mix(col, vec3(1.,.44,.1), min(1.,exp(-y*mix(24.,17.,uDay))*a8*a2*.85));
          float s = max(dot(d,uSun),0.);
          col += vec3(1.,.66,.32)*(pow(s,5200.)*2.4 + pow(s,520.)*.42 + pow(s,70.)*.07)*mix(.85,1.2,uDay);
          // high thin cloud, lit from below near the sun
          vec2 cp = d.xz/(y+.16);
          float c1 = texture2D(uNoise, vec2(cp.x*.05+cp.y*.018, cp.y*.17)+uTime*.0005).r;
          float c2 = texture2D(uNoise, vec2(cp.x*.13-cp.y*.03, cp.y*.41)-uTime*.0008).g;
          float c = smoothstep(.46,.95, c1*.68+c2*.32) * smoothstep(.0,.13,y) * (1.-smoothstep(.16,.5,y));
          col = mix(col, mix(vec3(.022,.05,.125), vec3(.78,.34,.12), min(1.,a8*1.1*exp(-y*3.2))), c*.62);
          float st = step(.9985, h(floor(d.xy*420.)+floor(d.z*420.)));
          col += st*.3*smoothstep(.24,.7,y)*(1.-uDay);
          col = mix(col, vec3(.006,.011,.026), uContour);
          col += (h(gl_FragCoord.xy)-.5)/200.;
          gl_FragColor = vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { mesh, uniforms };
}
