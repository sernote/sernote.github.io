// The same height field is used for the AVIF cover and for the animated mesh.
// x is horizontal in cover units, z is distance from the rear of the scene.
const { exp, sin, cos } = Math;
const bump = (x: number, center: number, width: number) => exp(-(((x - center) / width) ** 2));

function elevation(x: number, z: number) {
  const phase = x + z * 245;
  const ridge = bump(z + .1 * sin(x / 102 + z * 2), .31, .33) * (
    136 * bump(phase, 761, 243) + 118 * bump(phase, 873, 114) + 66 * bump(phase, 831, 60) +
    92 * bump(phase, 530, 99) + 154 * bump(phase, 1145, 126) +
    28 * sin(x / 97 + z * 13) + 14 * sin(x / 39 + z * 8) +
    10 * sin(x / 27 - z * 12) + 7 * sin(x / 15 + z * 15) + 4 * sin(x / 6 + z * 29)
  );
  const hills = bump(z, .68, .25) * (
    215 * bump(x, 1300 - 375 * z, 208) + 81 * bump(x, 900 - z * 185, 190) +
    77 * bump(x, 380 + 165 * z, 100) + 36 * sin(x / 75 + z * 10) + 8 * sin(x / 32 - z * 7)
  );
  const foreground = bump(z, .922, .162) * (
    207 * bump(x, 1300 - z * 860, 211) + 170 * bump(x, 452 + 680 * z, 255) +
    52 * sin(x / 84 - z * 11) + 9 * sin(x / 32 - z * 17)
  );
  return 303 + z * 398 - ridge - hills - foreground + 62 * bump(x, 130, 238) + 12 * cos(x / 132 - z * 5);
}

/** Yield while preparing the mesh so input can be handled on slower phones. */
export async function prepareMesh() {
  let sliceStart = performance.now();
  const cols = 321;
  const rows = 152;
  const mesh = new Float32Array((rows + 2) * cols * 4);
  const indices = new Uint16Array((rows + 1) * 2 * (cols + 1));
  const sparks = new Float32Array(1700 * 4);
  for (let col = 0; col < cols; col++) {
    if (col % 8 === 0 && performance.now() - sliceStart > 6) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      sliceStart = performance.now();
    }
    const x = col * 4 - 40;
    let crest = 640;
    let depth = 0;
    for (let row = 0; row < rows; row++) {
      const z = row * .008;
      const y = elevation(x, z);
      if (y < crest) {
        crest = y;
        depth = z;
      }
      const k = ((row + 2) * cols + col) * 4;
      mesh[k] = x;
      mesh[k + 1] = y;
      mesh[k + 2] = z;
    }
    // Give adjacent faces the same displacement at their silhouette. The
    // foreground can then move without exposing a second copy of the edge.
    function visibleDepth(y: number) {
      let depth = 0;
      for (let row = rows - 1; row >= 0; row--) {
        const k = ((row + 2) * cols + col) * 4;
        if (mesh[k + 2] <= depth) break;
        const d = Math.min(1, (y - mesh[k + 1] + 95) / 165);
        if (d > 0) depth = Math.max(depth, mesh[k + 2] * d * d * (3 - 2 * d));
      }
      return depth;
    }
    for (let row = 0; row < rows; row++) {
      const k = ((row + 2) * cols + col) * 4;
      mesh[k + 3] = visibleDepth(mesh[k + 1]);
    }
    mesh.set([x, -60, depth, -visibleDepth(crest)], col * 4);
    mesh.set([x, crest, depth, -visibleDepth(crest)], (cols + col) * 4);
  }
  let index = 0;
  for (let row = 0; row <= rows; row++) {
    const start = row * cols;
    indices[index++] = start;
    for (let i = 0; i < cols; i++) {
      indices[index++] = start + i;
      indices[index++] = start + i + cols;
    }
    indices[index++] = start + 2 * cols - 1;
  }
  for (let k = 0; k < sparks.length; k += 4) {
    const x = 360 + Math.random() * 880;
    const i = (cols + Math.floor((x + 40) / 4)) * 4;
    sparks.set([x, mesh[i + 1], mesh[i + 2], Math.random()], k);
  }
  return { mesh, indices, sparks };
}

const vertexSource = `#version 300 es
  layout (location = 0) in vec4 vertex;
  uniform float time;
  uniform vec2 look;
  uniform vec3 cursor;
  uniform float scale;
  uniform bool particles;
  out vec4 point;
  out float wave;
  out float intensity;

  void main() {
    vec3 p = vertex.xyz;
    float z = particles ? p.z : abs(vertex.w);
    float t = time;
    float wind = sin(p.x*.009 + z*4. - t*.85) * (5.+7.*z)
               + sin(p.x*.017 - z*6. + t*.92) * (2.+3.*z)
               + cos(p.x*.031 + z*8. - t*1.2) * 1.7;
    vec2 camera = look * vec2(24., 16.) * (.20 - z);
    float dist = length((p.xy - cursor.xy) * vec2(.9, 1.));
    float touch = exp(-dist*dist/18000.) * cursor.z;
    float phase = p.x - z*230. + sin(z*13. + p.x*.009)*30. - t*140.;
    float beam = abs(mod(phase - 510. + 760., 1520.) - 760.);
    wave = exp(-beam*beam/2800.) + .4*exp(-beam*beam/240.);
    vec2 position = p.xy + camera;
    position.x += (4.+4.*z) * sin(z*3.7 + t*.47);
    position.y += wind - touch*(11. + 3.*sin(dist*.05 - t*3.)) - wave*2.;
    intensity = touch;
    point = vertex;
    if (particles) {
      float key = vertex.w;
      float life = fract(key*117.3 + t*(.06 + .12*key));
      float distanceUp = life*(20.+220.*key*key);
      position.y -= distanceUp - 24.;
      position.x += sin(life*6.+key*39.)*(8.+12.*key) + distanceUp*.13;
      position -= look*vec2(15., 10.)*life;
      intensity = sin(life*3.14159)*(.34 + .35*sin(key*47.+t*1.65))*(.4 + wave + touch);
      gl_PointSize = max(1.,scale*(1.1+key*key*2.4));
    }
    point.z = z;
    point.w = vertex.w <= 0. ? 0. : 1.;
    point.xy = vertex.xy / vec2(1200.,640.);
    float depth = vertex.w <= 0. ? .98 : .85 - p.z*1.4;
    gl_Position = vec4(position / vec2(600., -320.) + vec2(-1.,1.),depth,1.);
  }`;

const fragmentSource = `#version 300 es
  precision highp float;
  uniform sampler2D cover;
  uniform bool particles;
  uniform float time;
  in vec4 point;
  in float wave;
  in float intensity;
  out vec4 color;

  void main() {
    if (particles) {
      float spark = 1. - smoothstep(.0,.5,length(gl_PointCoord - .5));
      color = vec4(.58,.83,1.,intensity*spark);
      return;
    }
    vec3 base = texture(cover, point.xy).rgb;
    float shimmer = sin(abs(point.z)*54. - time*2. + point.x*11.)*.07 + .07;
    float light = (shimmer + wave*.60 + intensity*.54) * point.w;
    vec3 hue = vec3(.31, .67, 1.);
    vec3 lit = base + hue * light * (base.g*.9 + .03);
    lit += vec3(.035,.13,.27) * intensity * (.40 + point.w*.30);
    color = vec4(lit,1.);
  }`;

/** One indexed draw for the surface and one additive pass for wind-borne points. */
export function landscape(
  canvas: HTMLCanvasElement,
  poster: HTMLImageElement,
  { mesh, indices, sparks }: Awaited<ReturnType<typeof prepareMesh>>
) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, poster);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.clearColor(6 / 255, 9 / 255, 15 / 255, 1);

  const surface = gl.createBuffer();
  const order = gl.createBuffer();
  const dust = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, surface);
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, dust);
  gl.bufferData(gl.ARRAY_BUFFER, sparks, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

  const time = gl.getUniformLocation(program, "time");
  const cursor = gl.getUniformLocation(program, "cursor");
  const look = gl.getUniformLocation(program, "look");
  const scale = gl.getUniformLocation(program, "scale");
  const particles = gl.getUniformLocation(program, "particles");

  return {
    resize(width: number, height: number) {
      const density = Math.min(devicePixelRatio || 1, 2, 2200 / width);
      const w = Math.round(width * density);
      const h = Math.round(height * density);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(scale, canvas.width / 1200);
    },
    draw(seconds: number, x: number, y: number, power: number, cameraX: number, cameraY: number) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(time, seconds);
      gl.uniform3f(cursor, x, y, power);
      gl.uniform2f(look, cameraX, cameraY);
      gl.uniform1i(particles, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.bindBuffer(gl.ARRAY_BUFFER, surface);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.drawElements(gl.TRIANGLE_STRIP, indices.length, gl.UNSIGNED_SHORT, 0);

      gl.uniform1i(particles, 1);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.bindBuffer(gl.ARRAY_BUFFER, dust);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, sparks.length / 4);
      gl.disable(gl.BLEND);
    },
    dispose() {
      gl.deleteBuffer(surface);
      gl.deleteBuffer(order);
      gl.deleteBuffer(dust);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    }
  };
}
