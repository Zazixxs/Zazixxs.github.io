// A perspective ray through the two glass faces and the spheres between them.
// All lighting is procedural, including the studio lights reflected in the glass.
const vertexSource = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0, 1);
}`;

const fragmentSource = `#version 300 es
precision highp float;
out vec4 outColor;
uniform mat3 rotation;
uniform vec2 center;
uniform float size;
uniform float scale;
uniform int count;
uniform vec4 balls[${MAX_BALLS}];
uniform vec3 colors[${MAX_BALLS}];
const float cameraZ = ${CAMERA_Z.toFixed(1)};
const vec3 light = vec3(-0.49, 0.79, 0.37);
const vec3 ice = vec3(0.63, 0.84, 1.0);

float largest(vec3 v) { return max(max(v.x,v.y),v.z); }
float smallest(vec3 v) { return min(min(v.x,v.y),v.z); }
float sq(float f) { return f*f; }
float spot(float x, float width) { return exp(-sq(x/width)); }

// Return the closest sphere in a given direction, or -1 for a miss.
int traceBalls(vec3 origin, vec3 ray, out float distance, out float coverage) {
  int id = -1;
  distance = 100.0;
  coverage = 0.0;
  for (int i = 0; i < count; ++i) {
    vec3 v = balls[i].xyz - origin;
    float t = dot(v, ray);
    float r = balls[i].w;
    vec3 d = v - t*ray;
    float h = r*r - dot(d, d);
    float aa = r/scale;
    if (t > 0.001 && h > -aa && t - sqrt(max(h,0.0)) < distance) {
      id = i;
      distance = t - sqrt(max(h,0.0));
      coverage = smoothstep(-aa,aa,h);
    }
  }
  return id;
}

// Rounded rectangular light reflected in the lacquer.
float softbox(vec3 ray, vec3 direction, vec2 extent, float blur) {
  vec3 right = normalize(cross(direction, vec3(0,1,0)));
  vec3 up = cross(right, direction);
  vec2 uv = abs(vec2(dot(ray,right),dot(ray,up))) - extent;
  float d = length(max(uv,vec2(0))) + min(max(uv.x,uv.y),0.0);
  return (1.0-smoothstep(-blur,blur,d))*step(0.0,dot(ray,direction));
}

vec3 marble(int id, vec3 p, vec3 ray) {
  vec3 n = normalize(p - balls[id].xyz);
  vec3 reflected = reflect(ray,n);
  vec3 base = colors[id];
  float facing = clamp(dot(n,-ray),0.0,1.0);
  float fresnel = pow(1.0-facing,3.0);
  float diffuse = max(0.0,dot(n,light)*0.5+0.5);
  float occlusion = 1.0;
  vec3 bounce = vec3(0);
  for (int j = 0; j < count; j++) {
    if (j == id) continue;
    vec3 v = balls[j].xyz - p;
    float d = max(length(v),0.0001);
    float r = balls[j].w;
    float influence = sq(r/max(r,d))*max(0.0,dot(n,v/d));
    occlusion -= 0.62*influence;
    bounce += colors[j]*influence*0.27;
    // Small curved images of nearby balls in the glossy surface.
    float cone = dot(v/d,reflected);
    bounce += 0.29*colors[j]*min(0.55,r/d)*smoothstep(0.97-sq(r/d)*0.7,1.01,cone);
  }
  // Body color, darker at the terminator, with light returning through the rim.
  vec3 col = base*(0.12 + 1.05*pow(diffuse,1.46));
  col *= mix(vec3(1),base,0.92*(1.0-diffuse));
  col += base*base*(0.72*pow(1.0-facing,1.62) + 0.13*max(0.0,-n.y));
  col += base*vec3(0.24,0.16,0.38)*pow(max(0.0,dot(n,vec3(0.56,-0.8,0.23))),8.0);
  col = col*clamp(occlusion,0.24,1.0) + bounce;
  col += ice*(0.31*fresnel + 0.16*pow(max(0.0,reflected.y),4.0));
  vec3 key = normalize(vec3(-0.62,0.75,0.28));
  float highlight = softbox(reflected,key,vec2(0.35,0.16),0.12);
  float halo = pow(max(dot(reflected,key),0.0),11.0);
  col += vec3(0.86,0.95,1.0)*(0.77*highlight + 0.28*halo);
  col += vec3(0.81,0.90,1.0)*softbox(reflected,normalize(vec3(0.43,0.62,-0.72)),vec2(0.49,0.055),0.05)*0.83;
  col += vec3(0.44,0.66,1.0)*softbox(reflected,normalize(vec3(0.94,0.02,-0.44)),vec2(0.07,0.47),0.10)*0.8;
  col += vec3(0.9,0.95,1.0)*pow(max(0.0,dot(reflected,normalize(vec3(-0.54,0.14,0.84)))),120.0)*0.46;
  return col;
}

// Bevels have a bright outer lip, a dark groove and a fine inner reflection.
vec3 rim(vec3 col, vec3 p, vec3 mask, vec3 localRay, bool front) {
  vec3 gap = max(1.0-abs(p),0.0) + mask*3.0;
  // Measure distance perpendicular to each edge in screen space, even
  // on faces viewed at a shallow angle. This keeps fine highlights smooth.
  float normalDot = max(0.001, dot(mask,abs(localRay)));
  vec3 projected = gap*normalDot*inversesqrt(vec3(sq(normalDot))+localRay*localRay);
  float d = smallest(projected);
  if (d > 0.26) return col;
  float along = dot(p, step(vec3(d+0.0001),projected)*(1.0-mask));
  float corner = smoothstep(0.78,1.0,abs(along));
  float a = 0.7/scale;
  vec3 world = rotation*p;
  float band = sin(world.x*3.8+world.y*2.7+world.z*1.6);
  float flare = pow(0.5+0.5*band,6.0);
  float bright = 0.44+0.35*band+0.62*flare+corner*0.59;
  vec3 hue = mix(vec3(0.26,0.84,1.0),vec3(0.74,0.64,1.0),
                 0.5+0.5*sin(2.4*world.x+world.y-2.0*world.z));
  float width = (front ? 0.039 : 0.023)*mix(0.53,1.0,normalDot);
  float lip = 1.0-smoothstep(0.006-a,0.006+a,d);
  float line = 1.0-smoothstep(0.003-a,0.003+a,abs(d-width));
  float bevel = 1.0-smoothstep(width-a,width+a,d);
  vec3 glass = mix(vec3(0.025,0.035,0.07),hue,(0.28+0.15*bright)*spot(d,width*0.45));
  glass += hue*(0.18+0.17*flare)*spot(d-width*0.76,0.004);
  float strength = front ? 1.0 : 0.46;
  col = mix(col,glass,strength*bevel*0.89);
  col += strength*(hue*0.16*bright*spot(d,0.082)
        + mix(hue,vec3(1),0.55)*lip*(0.28+bright*0.71)
        + hue*line*(0.17+0.57*bright));
  return col;
}

vec3 backGlass(vec3 p, vec3 normal, vec3 ray) {
  float floorLight = max(0.0,normal.y);
  vec3 wall = vec3(0.039,0.084,0.153) + vec3(0.086,0.093,0.123)*floorLight;
  wall += vec3(0.038,0.047,0.079)*(0.5+normal.x*0.5);
  wall += ice*0.035*(p.y + 0.12);
  float shadow = 0.0;
  vec3 bleed = vec3(0);
  for (int i=0; i<count; i++) {
    vec3 toBall = balls[i].xyz-p;
    float h = max(dot(normal,toBall),0.0);
    float r = balls[i].w;
    float gap = max(0.0,h-r);
    vec3 planar = toBall - normal*h;
    float pool = exp(-dot(planar,planar)/sq(r+0.14+gap*0.14));
    bleed += colors[i]*pool*0.39*exp(-gap*4.8);
    vec3 offset = planar - (light-dot(light,normal)*normal)*h*0.32;
    shadow += exp(-dot(offset,offset)/sq(r*0.83+gap*0.45)) * exp(-gap*2.25);
  }
  wall *= 1.0 - 0.82*min(1.0,shadow);
  wall += bleed;
  // A second ray gives each wall a dim, correctly positioned mirror image.
  float t, alpha;
  vec3 reflected = reflect(ray,normal);
  int id = traceBalls(p,reflected,t,alpha);
  if (id >= 0) {
    vec3 n = normalize(p+reflected*t-balls[id].xyz);
    float weight = (0.3+0.35*floorLight)*exp(-t*1.75)*alpha;
    vec3 image = colors[id]*(0.56+0.44*dot(n,light));
    image += ice*0.36*pow(max(0.0,dot(reflect(reflected,n),light)),25.0);
    wall = mix(wall,image,weight);
  }
  return wall;
}

void main() {
  vec2 uv = (gl_FragCoord.xy-0.5*size)/scale;
  vec3 eye = vec3(-center,cameraZ);
  vec3 ray = normalize(vec3(uv+center,-cameraZ));
  mat3 inverseRotation = transpose(rotation);
  vec3 ro = inverseRotation*eye;
  vec3 rd = inverseRotation*ray;
  // Slab intersections give both the entry and exit faces of the glass.
  vec3 inv = 1.0 / (rd+vec3(1e-8));
  vec3 t0 = (-1.0-ro)*inv;
  vec3 t1 = ( 1.0-ro)*inv;
  vec3 nearT = min(t0,t1);
  vec3 farT = max(t0,t1);
  float enter = largest(nearT);
  float leave = smallest(farT);
  vec3 frontMask = step(vec3(enter),nearT);
  vec3 backMask = step(farT,vec3(leave));
  float enterDot = dot(abs(rd),frontMask);
  float leaveDot = dot(abs(rd),backMask);
  float thickness = (leave-enter)*enterDot*leaveDot/length(vec2(enterDot,leaveDot));
  float opacity = smoothstep(-0.65,0.65,thickness*scale);
  if (opacity <= 0.0) discard;

  vec3 front = ro+rd*enter;
  vec3 back = ro+rd*leave;
  vec3 p = eye+enter*ray;
  vec3 normal = rotation*(-sign(rd)*frontMask);
  vec3 farNormal = rotation*(-sign(rd)*backMask);
  float t, coverage;
  int id = traceBalls(eye,ray,t,coverage);
  vec3 col = vec3(0);
  if (id < 0 || coverage < 1.0) {
    col = backGlass(eye+ray*leave,farNormal,ray);
    col = rim(col,back,backMask,rd,false);
  }
  if (id >= 0) col = mix(col,marble(id,eye+ray*t,ray),coverage);

  // The outside faces pick up soft window reflections and nearby color.
  float grazing = sq(1.0-abs(dot(normal,ray)));
  vec3 reflected = reflect(ray,normal);
  float stripe = dot(p,vec3(0.87,-0.36,0.28))+0.90;
  float streak = spot(stripe,0.32) + 0.38*spot(stripe-0.46,0.08);
  vec3 sheen = ice*(0.012+0.065*grazing + 0.072*streak);
  sheen += vec3(0.069,0.081,0.11)*max(normal.y,0.0);
  sheen += vec3(0.039,0.054,0.104)*max(normal.x,0.0);
  sheen += ice*0.10*softbox(reflected,normalize(vec3(-0.91,0.2,-0.5)),vec2(0.36,0.26),0.24);
  for (int i=0; i<count; ++i) {
    vec3 v = balls[i].xyz-p;
    sheen += colors[i]*0.095*exp(-dot(v,v)*9.0);
  }
  col = col*(1.0-0.17*grazing) + sheen;
  col = rim(col,front,frontMask,rd,true);
  outColor = vec4(col,opacity);
}`;

function rgb(hex) {
  return [1,3,5].map(i => parseInt(hex.slice(i,i+2),16) / 255);
}

function createRenderer(canvas) {
  const options = {alpha: true, antialias: false, depth: false, premultipliedAlpha: false};
  const gl = canvas.getContext('webgl2',options);
  if (!gl) return canvasRenderer(canvas);

  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,vertexSource);
  attach(gl.FRAGMENT_SHADER,fragmentSource);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniforms = {};
  for (const name of ['rotation','center','size','scale','count','balls','colors']) {
    uniforms[name] = gl.getUniformLocation(program,name);
  }
  const positions = new Float32Array(4*MAX_BALLS);
  const colors = new Float32Array(3*MAX_BALLS);
  return (sim,scale) => {
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix3fv(uniforms.rotation,false,sim.axes.flat());
    gl.uniform2f(uniforms.center,sim.center[0],sim.center[1]);
    gl.uniform1f(uniforms.size,canvas.width);
    gl.uniform1f(uniforms.scale,scale);
    gl.uniform1i(uniforms.count,sim.balls.length);
    sim.balls.forEach((b,i) => {
      positions.set(sub(b.p,sim.center),i*4);
      positions[i*4+3] = b.r;
      colors.set(rgb(b.color),i*3);
    });
    gl.uniform4fv(uniforms.balls,positions);
    gl.uniform3fv(uniforms.colors,colors);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

// A software view of the same simulation for devices without WebGL 2.
function canvasRenderer(canvas) {
  const c = canvas.getContext('2d');
  function circle(x,y,r,fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x,y,r,0,Math.PI*2);
    c.fill();
  }
  function drawBall(b,x,y,r) {
    c.save();
    c.translate(x,y);
    c.scale(r,r);
    const color = rgb(b.color);
    const shade = (k,f=0) => 'rgb(' + color.map(x => Math.round(255*(k*x+f))).join(',') + ')';
    const g = c.createRadialGradient(-.36,-.51,0,-.11,-.18,1.17);
    g.addColorStop(0,shade(.85,.34));
    g.addColorStop(.33,shade(1.06,.02));
    g.addColorStop(.64,shade(.71));
    g.addColorStop(.83,shade(.37));
    g.addColorStop(1,shade(.84,.03));
    circle(0,0,1,g);
    const rim = c.createRadialGradient(0,0,.61,0,0,1);
    rim.addColorStop(0,'#00000000');
    rim.addColorStop(.75,'#00042218');
    rim.addColorStop(1,'#bedfff88');
    circle(0,0,1,rim);
    c.rotate(-.67);
    c.fillStyle = '#ffffffde';
    c.beginPath();
    c.ellipse(0,-.61,.187,.079,0,0,Math.PI*2);
    c.fill();
    c.lineWidth = .035;
    c.strokeStyle = '#cff4ffbf';
    c.beginPath();
    c.arc(0,0,.9,-.31,.69);
    c.stroke();
    circle(-.16,-.25,.04,'#fff9');
    c.restore();
  }
  return (sim,scale) => {
    const project = p => [0,1].map(i => scale*(p[i]*CAMERA_Z/(CAMERA_Z-p[2])-sim.center[i])*(i ? -1 : 1));
    c.clearRect(0,0,canvas.width,canvas.height);
    c.save();
    c.translate(canvas.width/2,canvas.height/2);
    const corners = Array.from({length:8},(_,i) => {
      const p = [...sim.center];
      sim.axes.forEach((axis,j) => addScaled(p,axis,i & (1<<j) ? 1 : -1));
      return project(p);
    });
    function face(indices,front,normal) {
      c.beginPath();
      indices.forEach(i => c.lineTo(...corners[i]));
      c.closePath();
      const grad = c.createLinearGradient(...corners[indices[0]],...corners[indices[2]]);
      grad.addColorStop(0,front ? '#4e9bf912' : '#243959cf');
      grad.addColorStop(.55,front ? '#e5faff12' : '#071124d9');
      grad.addColorStop(1,front ? '#6288f20a' : '#324b75da');
      c.fillStyle = grad;
      c.fill();
      const shine = c.createLinearGradient(...corners[indices[1]],...corners[indices[3]]);
      shine.addColorStop(0,'#fbffff');
      shine.addColorStop(.21,'#88bdff');
      shine.addColorStop(.46,'#597b9e');
      shine.addColorStop(.78,'#aeffff');
      shine.addColorStop(1,'#e1cfff');
      c.lineJoin = 'round';
      c.lineWidth = scale*.05;
      c.strokeStyle = '#94daff44';
      c.stroke();
      c.lineWidth = scale*.021;
      c.strokeStyle = front ? '#102447aa' : '#34528488';
      c.stroke();
      c.lineWidth = scale*.009;
      c.strokeStyle = front ? shine : '#9eb6e484';
      c.stroke();
      if (front) return;
      // Mirror ball centers across this plane and clip the reflection to it.
      c.save();
      c.clip();
      for (const b of sim.balls) {
        const height = 1 - dot(sub(b.p,sim.center),normal);
        if (height > 0.96) continue;
        const mirror = addScaled([...b.p],normal,2*height);
        const [x,y] = project(mirror);
        const radius = scale*b.r*CAMERA_Z/(CAMERA_Z-mirror[2]);
        const reflection = c.createRadialGradient(x,y,0,x,y,2*radius);
        reflection.addColorStop(0,b.color);
        reflection.addColorStop(.49,b.color+'99');
        reflection.addColorStop(.51,b.color+'4d');
        reflection.addColorStop(1,b.color+'00');
        c.globalAlpha = .5*(1-height)**2;
        circle(x,y,2*radius,reflection);
      }
      c.restore();
    }
    const near = [], far = [];
    [[0,2,6,4],[0,1,5,4],[0,1,3,2]].forEach((indices,i) => {
      const positive = dot(sim.axes[i],sub([0,0,CAMERA_Z],sim.center));
      for (const side of [-1,1]) {
        const faceIndices = indices.map(k => side > 0 ? k+(1<<i) : k);
        if (positive*side > 1) near.push(faceIndices);
        else far.push({indices:faceIndices,normal:sim.axes[i].map(x => side*x)});
      }
    });
    far.forEach(({indices,normal}) => face(indices,false,normal));
    for (const b of [...sim.balls].sort((a,b) => a.p[2]-b.p[2])) {
      drawBall(b,...project(b.p),scale*b.r*CAMERA_Z/(CAMERA_Z-b.p[2]));
    }
    near.forEach(indices => face(indices,true));
    c.restore();
  };
}
