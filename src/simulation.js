import * as T from 'three';
import { group, box, ink, gold } from './art.js';
import { exits } from './map.js';
import { painted } from './resort.js';

// Sunny Shore guarantees the same perfect weather on every visit.
export function projection(scene, uniforms) {
  const sky = new T.Mesh(
    new T.SphereGeometry(106, 40, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
    varying vec3 direction;
    void main(){
      direction=position;
      gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
    }`,
      fragmentShader: `
    varying vec3 direction;
    uniform float clockTime;
    float disk(vec2 p,float r){return 1.-smoothstep(r-.014,r+.014,length(p));}
    vec3 sunshine(vec3 bg,vec2 p){
      vec3 ink=vec3(.135,.091,.245);
      float r=length(p);
      vec3 col=mix(bg,vec3(1.,.98,.65),.23/(1.+r*r));
      float size=.79+.2*smoothstep(-.85,1.,cos(13.*atan(p.y,p.x)));
      col=mix(col,vec3(1.,.715,.045),1.-smoothstep(size-.017,size+.017,r));
      col=mix(col,vec3(1.,.875+p.y*.145,.146),disk(p,.73));
      vec2 side=vec2(abs(p.x),p.y);
      vec2 eye=side-vec2(.24,.09);
      eye.y/=.18+.82*smoothstep(.02,.13,abs(mod(clockTime,5.1)-2.4));
      col=mix(col,vec3(1.,.476,.416),disk((side-vec2(.405,-.13))*vec2(.7,1.),.09));
      col=mix(col,ink,disk(eye*vec2(1.43,1.),.133));
      col=mix(col,vec3(1.),disk(eye-vec2(.021,.05),.033));
      float smile=abs(length(p-vec2(0.,-.015))-.294);
      return mix(col,ink,(1.-smoothstep(.028,.052,smile))*(1.-smoothstep(-.205,-.149,p.y)));
    }
    void main(){
      vec3 n=normalize(direction);
      vec3 col=mix(vec3(.96,1.,.96),vec3(.02,.64,1.),smoothstep(-.035,.59,n.y));
      col=mix(col,vec3(.045,.36,.95),smoothstep(.55,1.,n.y));
      vec3 center=normalize(vec3(.53,.44,-1.));
      vec3 axis=normalize(cross(center,vec3(0.,1.,0.)));
      vec2 xy=vec2(dot(n,axis),dot(n,cross(axis,center)));
      if(dot(n,center)>.9) col=sunshine(col,xy*9.3);
      gl_FragColor=vec4(col,1.);
    }`,
    }),
  );
  // Draw behind opaque geometry using the existing depth buffer.
  sky.renderOrder = 20;
  sky.frustumCulled = false;
  scene.add(sky);
}

// The illuminated doors lead right back to the plaza. The tunnel is rendered
// inside each opening, so there is no second map or full-screen post-process.
export function gates(scene, structure, uniforms) {
  const tunnel = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 p;
    void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
    varying vec2 p;
    uniform float clockTime;
    void main(){
      float r=max(abs(p.x),abs(p.y));
      float track=fract(log(max(.01,r))*1.56+clockTime*.7);
      float line=smoothstep(.86,1.,track);
      vec3 accent=vec3(.026,1.,.879);
      vec3 bg=vec3(.057,.045,.243)+accent*(.08+line*.89+.35*pow(r,4.));
      bg+=accent*.38*(1.-smoothstep(.0,.034,abs(abs(p.x)-abs(p.y))));
      gl_FragColor=vec4(mix(bg,vec3(.93,1.,.95),1.-smoothstep(.065,.19,r)),1.);
    }`,
  });
  const label = painted(scene, 2.1, 0.55, 0, 0, 0, (c) => {
    c.scale(1, 2.1 / 0.55);
    c.fillStyle = '#007d65';
    c.fillRect(0, 0, 512, 136);
    c.fillStyle = '#fff';
    c.font = '107px Lilita';
    c.fillText('EXIT', 55, 103);
    c.beginPath();
    c.moveTo(395, 16);
    c.lineTo(461, 78);
    c.lineTo(423, 78);
    c.lineTo(423, 116);
    c.lineTo(369, 116);
    c.lineTo(369, 78);
    c.lineTo(330, 78);
    c.fill();
  });
  label.material = new T.MeshBasicMaterial({ map: label.material.map });
  const plane = new T.PlaneGeometry(1.87, 2.4);
  for (const [i, { x, y, z, dx, dz }] of exits.entries()) {
    const frame = group(structure, x, y, z),
      lights = group(scene, x, y, z);
    const lip = dx !== 0 || y > 0 ? 0.094 : 0;
    frame.position.x += lip * dx;
    frame.position.z += lip * dz;
    lights.position.copy(frame.position);
    frame.rotation.y = lights.rotation.y = Math.atan2(dx, dz);
    const screen = new T.Mesh(plane, tunnel);
    screen.position.set(0, 1.2, 0.298);
    lights.add(screen);
    const sign = i === 0 ? label : label.clone();
    sign.position.set(0, 2.679, 0.315);
    lights.add(sign);
    box(frame, ink, 0, 1.5, 0.117, 2.31, 3.015, 0.332, 0.077);
    for (const s of [-1, 1]) {
      box(frame, 0x52ffbf, 1.006 * s, 1.19, 0.304, 0.101, 2.37, 0.041);
      for (let j = 0; j < 4; j++)
        box(frame, gold, 1.106 * s, 0.136 + j * 0.25, 0.303, 0.1, 0.132, 0.029).rotation.z = s * 0.318;
      for (let j = 0; j < 3; j++)
        box(frame, 0x41ffd1, 0.28 * s, 0.023, 0.8 + 0.56 * j, 0.674, 0.027, 0.175).rotation.y = -s * 0.51;
    }
  }
}
