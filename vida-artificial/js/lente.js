// El microscopio. Primero cada partícula deja una mancha borrosa de su tinte en una textura pequeña
// (la «densidad»); de ella salen los cuerpos con su membrana y su halo. Encima van los gránulos.
const Lente = {
  crea(cv, colores) {
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
    const prog = (v, f) => {
      const p = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const s = gl.createShader(t); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      const u = {}; return { p, u: n => u[n] ?? (u[n] = gl.getUniformLocation(p, n)) };
    };
    // un punto por partícula. La tinta se guarda como absorbancia: lo que le quita a la luz blanca
    const PUNTO = `in vec2 pos; in float esp; uniform vec2 campo; uniform float tam; uniform vec3 tinta[7]; out vec3 t;
      void main(){ gl_Position = vec4(pos.x / campo.x * 2. - 1., 1. - pos.y / campo.y * 2., 0, 1); gl_PointSize = tam; t = tinta[int(esp)]; }`;
    const mancha = prog(PUNTO, `in vec3 t; out vec4 o; uniform float peso;
      void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; float w = (1. - r) * (1. - r) * peso; o = vec4(-log(t) * w, w); }`);
    const grano = prog(PUNTO, `in vec3 t; out vec4 o; uniform float tam;
      void main(){ float d = length(gl_PointCoord * 2. - 1.), e = 2. / tam;
        float a = 1. - smoothstep(1. - e * 1.5, 1., d); if (a <= 0.) discard;
        float nucleo = 1. - smoothstep(.3, .55, d), brillo = smoothstep(.45, 0., length(gl_PointCoord * 2. - vec2(.72, .72)));
        vec3 c = mix(mix(vec3(1), t, .72), t * .55, nucleo); c = mix(c, vec3(1), brillo * .5);
        o = vec4(mix(vec3(1), c, a), 1); }`);
    const PANTALLA = `out vec2 uv; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; uv = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;
    const apaga = prog(PANTALLA, `in vec2 uv; out vec4 o; void main(){ o = vec4(0); }`);
    const campoClaro = prog(PANTALLA, `in vec2 uv; out vec4 o; uniform sampler2D D; uniform vec2 res, paso; uniform vec3 dedo; uniform float radio, huye, dpr;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){
        vec2 px = gl_FragCoord.xy / dpr, centro = (uv - .5) * res;
        vec4 s = texture(D, uv);
        float d = s.a;
        for (int i = 0; i < 4; i++) d += texture(D, uv + paso * 1.6 * vec2(i < 2 ? (i == 0 ? 1. : -1.) : 0., i < 2 ? 0. : (i == 2 ? 1. : -1.))).a;
        d /= 5.;
        d *= .9 + .2 * ruido(px / 9.);
        vec3 tinte = s.a > .001 ? s.rgb / s.a : vec3(0);
        // el agua: luz desigual, grumos y motas en el vidrio
        vec3 c = vec3(.905, .925, .84);
        c *= .97 + .05 * ruido(px / 190.) + .025 * ruido(px / 23.) + .02 * h(floor(px));
        c -= .09 * smoothstep(.86, .93, ruido(px / 5.5 + 40.)) * smoothstep(.55, .8, ruido(px / 80.));
        // halo de contraste de fases, membrana y citoplasma
        float halo = smoothstep(.12, .7, d) * (1. - smoothstep(.75, 1.15, d));
        float dentro = smoothstep(.9, 1.15, d), pared = dentro * (1. - smoothstep(1.2, 1.75, d));
        c += halo * .09;
        c *= exp(-tinte * (dentro * (.12 + .08 * min(d, 3.5) + .14 * smoothstep(.45, .75, ruido(px / 7.))) + pared * .9));
        // la aguja con la que se toca
        if (radio > 0.) { float r = abs(distance(gl_FragCoord.xy, dedo.xy) - radio);
          c = mix(c, mix(vec3(.12, .16, .14), vec3(.75, .12, .3), huye), (1. - smoothstep(.6 * dpr, 1.8 * dpr, r)) * .55); }
        // el ocular: se oscurece y se tiñe en las esquinas
        float v = length(centro / res) * 1.414;
        c *= mix(vec3(1), vec3(.42, .47, .40), smoothstep(.55, 1.12, v));
        o = vec4(c, 1);
      }`);
    const vaoVacio = gl.createVertexArray(), vao = gl.createVertexArray(), bPos = gl.createBuffer(), bEsp = gl.createBuffer();
    gl.bindVertexArray(vao);
    for (const [b, pr, n, tipo] of [[bPos, 'pos', 2, gl.FLOAT], [bEsp, 'esp', 1, gl.UNSIGNED_BYTE]]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      for (const g of [mancha, grano]) gl.bindAttribLocation(g.p, pr == 'pos' ? 0 : 1, pr);
      const l = pr == 'pos' ? 0 : 1; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, tipo, false, 0, 0);
    }
    for (const g of [mancha, grano]) gl.linkProgram(g.p); // con los atributos ya en su sitio
    const tinta = new Float32Array(colores.flatMap(c => [1, 3, 5].map(i => Math.max(.04, parseInt(c.slice(i, i + 2), 16) / 255))));
    const tex = gl.createTexture(), fbo = gl.createFramebuffer();
    let w = 0, h = 0, dw = 0, dh = 0, dpr = 1, pos = new Float32Array(0), nueva = true;
    return {
      mide(W, H, d) {
        w = W; h = H; dpr = d; dw = Math.max(2, Math.round(W / 2)); dh = Math.max(2, Math.round(H / 2)); nueva = true;
        gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, dw, dh, 0, gl.RGBA, gl.HALF_FLOAT, null);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      },
      // life: las partículas; escala: píxeles de pantalla por unidad de su mundo
      pinta(life, escala, estelas, ptr) {
        if (!w) return;
        const n = life.n;
        if (pos.length != n * 2) pos = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) { pos[2 * i] = life.x[i]; pos[2 * i + 1] = life.y[i]; }
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STREAM_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, bEsp); gl.bufferData(gl.ARRAY_BUFFER, life.s.subarray(0, n), gl.STREAM_DRAW);
        const usa = (g, tam) => { gl.useProgram(g.p); gl.uniform2f(g.u('campo'), life.Wu, life.Hu); gl.uniform1f(g.u('tam'), tam); gl.uniform3fv(g.u('tinta'), tinta); };
        // la densidad; con estelas, la anterior se va borrando en vez de quitarse de golpe
        const queda = estelas ? .72 : 0;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, dw, dh);
        if (nueva || !queda) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); nueva = false; }
        else { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, queda); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); gl.bindVertexArray(vaoVacio); gl.useProgram(apaga.p); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(vao); }
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        usa(mancha, Math.max(6, .047 * escala * dw / w)); gl.uniform1f(mancha.u('peso'), 1 - queda);
        gl.drawArrays(gl.POINTS, 0, n);
        // a la pantalla
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND);
        gl.bindVertexArray(vaoVacio); gl.useProgram(campoClaro.p);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        const u = campoClaro.u;
        gl.uniform2f(u('res'), w, h); gl.uniform2f(u('paso'), 1 / dw, 1 / dh); gl.uniform1f(u('dpr'), dpr);
        gl.uniform3f(u('dedo'), ptr.x * escala * dpr, cv.height - ptr.y * escala * dpr, 0);
        gl.uniform1f(u('radio'), ptr.on ? ptr.r * escala * dpr : 0); gl.uniform1f(u('huye'), ptr.mode == 'repel' ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        // los gránulos, multiplicando como la tinta
        gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO);
        usa(grano, Math.max(3, Math.min(64, .0125 * escala * dpr)));
        gl.drawArrays(gl.POINTS, 0, n);
      }
    };
  }
};
