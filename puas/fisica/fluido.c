// Núcleo físico de Púas. Se entrega ya compilado (fluido.wasm); para rehacerlo: ./compila.sh
//
// Incógnitas: espesor h(x,y) y velocidad (ux,uy) en las caras de una malla periódica.
//   ∂h/∂t = −∇·(m(h) u)                      volumen: flujos entre celdas, exacto
//   ∂u/∂t = −∇p − γ(h) u                     inercia y rozamiento viscoso
//   p = g·h + b(x) − κ(h) + Π(h) − E(h)·W(x) − E'(h)·½Mₙ²·R(Λh)² + f(x,t)
//
//   κ ≈ ∇²h  curvatura de la superficie (tensión superficial), linealizada: con la completa,
//        un campo de alturas degenera en columnas de pared vertical que el líquido real no hace
//   Π   energía de mojado: da ángulo de contacto y permite gotas y zonas secas
//   W   energía magnética del volumen: arrastra el líquido hacia el campo fuerte
//   E   caída del campo con la altura, ≈ e^(−h/ℓ). Cerca de un imán aumenta el peso
//       efectivo y por eso las púas salen más finas y juntas
//   ½Mₙ²R²  tirón magnético normal en la superficie (inestabilidad de Rosensweig)
//   Λ = |k|  operador no local: cuánto sobresale cada punto respecto a su entorno
//   R(s) = (1+χ)/(1+χe^(−s))  con s = cΛh / √(1+(cΛh/sm)²)
//        La superficie plana ve la desimanación máxima (R=1); una aguja, casi ninguna.
//        La pendiente en 0 es la exacta de la teoría lineal. El resto de la curva es un
//        cierre nuestro: limita el campo en la punta y produce la histéresis.
//
// Unidades: longitud capilar √(σ/ρg) = 1, ρ = g = σ = 1  ⇒  k crítico = 1, λ crítica = 2π.
#define NM 256
#define G 4
#define ST (NM + 2 * G)
#define SZ (ST * (NM + 2))
#define NC 64
#define AL __attribute__((aligned(16)))
#define EX(name) __attribute__((export_name(name)))
typedef float f32;
void *memcpy(void *d, const void *s, unsigned long k) { char *a = d; const char *c = s; while (k--) *a++ = *c++; return d; }
void *memset(void *d, int v, unsigned long k) { char *a = d; while (k--) *a++ = v; return d; }
static inline f32 sq(f32 x) { return __builtin_sqrtf(x); }
static inline f32 fexp(f32 x) {
  f32 t = x * 1.442695041f, fi = __builtin_floorf(t), f = t - fi;
  union { int i; f32 f; } u; u.i = ((int)fi + 127) << 23;
  return u.f * (1.f + f * (.6931472f + f * (.2402265f + f * (.0554906f + f * (.0096813f + f * .0013398f)))));
}

static f32 h[SZ] AL, ux[SZ] AL, uy[SZ] AL, b[SZ] AL, W[SZ] AL, P[SZ] AL, il[SZ] AL, fz[SZ] AL, lam[SZ] AL;
static f32 p[SZ] AL, q[SZ] AL, fx[SZ] AL, fy[SZ] AL, ot[SZ] AL;
static f32 re[NM * NM] AL, im[NM * NM] AL, tmp[NM * NM] AL;
static f32 cW[(NC + 3) * (NC + 3)], cP[(NC + 3) * (NC + 3)], cI[(NC + 3) * (NC + 3)];  // campo en malla gruesa
static f32 cH[NC * NC], cT[NC * NC], cGx[NC * NC], cGy[NC * NC];
static f32 k2[NM], kk[NM];
// |k| con las ondas de menos de ~4 celdas apagadas: la malla no las resuelve y darían ruido
static inline f32 lamk(f32 kq, f32 c4) { return sq(kq) / (1 + kq * kq * c4); }
static f32 c4;
static int freq[NM], neg[NM], pos[NM], n, nst, sm_[8], sr[8], sq_[8];
static f32 tw[8][NM * 6];
static f32 pk[4096 * 4];
static f32 L, dx;
static struct { f32 g, chi, sm, S, delta, gam0, gam1, hm, noise, gx, gy, w0; } K AL;
static unsigned rs[4] AL = {123456789u, 362436069u, 521288629u, 88675123u};
static f32 maxU;

#define ROW(y) (((y) + 1) * ST + G)
#define FY for (int y = 0; y < n; y++)
#define FX for (int x = 0; x < n; x++)

static double dsin(double x) {  // seno preciso sin libm
  const double pi = 3.14159265358979323846;
  while (x > pi) x -= 2 * pi; while (x < -pi) x += 2 * pi;
  if (x > pi / 2) x = pi - x; if (x < -pi / 2) x = -pi - x;
  double t = x, s = x, x2 = x * x;
  for (int i = 1; i < 11; i++) { t *= -x2 / ((2 * i) * (2 * i + 1)); s += t; }
  return s;
}
static double dcos(double x) { return dsin(x + 1.57079632679489661923); }
static void ghost(f32 *a) {
  FY { f32 *r = a + ROW(y); for (int i = 1; i <= G; i++) { r[-i] = r[n - i]; r[n + i - 1] = r[i - 1]; } }
  f32 *t = a + ROW(-1) - G, *s = a + ROW(n - 1) - G; for (int i = 0; i < n + 2 * G; i++) t[i] = s[i];
  t = a + ROW(n) - G; s = a + ROW(0) - G; for (int i = 0; i < n + 2 * G; i++) t[i] = s[i];
}
static void rec(int start, int len, int f0, int stride, int s) {
  if (len == 1) { freq[start] = f0; return; }
  for (int j = 0; j < sr[s]; j++) rec(start + j * sq_[s], sq_[s], f0 + j * stride, stride * sr[s], s + 1);
}
EX("init") void init(int nn, f32 LL) {
  n = nn; L = LL; dx = L / n; nst = 0; c4 = dx * dx * dx * dx / (2.f * 2.f * 2.f * 2.f);
  const double pi = 3.14159265358979323846;
  for (int m = n; m > 1;) {
    int r = m % 4 == 0 ? 4 : 2, qq = m / r;
    for (int i = 0; i < qq; i++) for (int j = 1; j < r; j++) {
      double a = -2 * pi * i * j / m;
      tw[nst][i * 6 + (j - 1) * 2] = dcos(a); tw[nst][i * 6 + (j - 1) * 2 + 1] = dsin(a);
    }
    sm_[nst] = m; sr[nst] = r; sq_[nst] = qq; nst++; m = qq;
  }
  rec(0, n, 0, 1, 0);
  for (int i = 0; i < n; i++) pos[freq[i]] = i;
  for (int i = 0; i < n; i++) {
    neg[i] = pos[(n - freq[i]) % n];
    int m = freq[i] > n / 2 ? freq[i] - n : freq[i];
    f32 k = 2 * pi * m / L; kk[i] = k * k; k2[i] = (2 - 2 * dcos(k * dx)) / (dx * dx);
  }
  f32 *A[] = {h, ux, uy, b, W, P, il, fz, lam, p, q, fx, fy, ot};
  for (int a = 0; a < 14; a++) for (int i = 0; i < SZ; i++) A[a][i] = 0;
}
static void cols(int inv) {
  for (int z = 0; z < nst; z++) {
    int s = inv ? nst - 1 - z : z, m = sm_[s], Q = sq_[s];
    for (int o = 0; o < n; o += m) for (int i = 0; i < Q; i++) {
      const f32 *t = tw[s] + i * 6;
      f32 *restrict ar = re + (o + i) * n, *restrict ai = im + (o + i) * n, *restrict br = ar + Q * n, *restrict bi = ai + Q * n;
      if (sr[s] == 2) {
        const f32 c1 = t[0], s1 = t[1];
        if (!inv) for (int j = 0; j < n; j++) { f32 x = ar[j] - br[j], y = ai[j] - bi[j]; ar[j] += br[j]; ai[j] += bi[j]; br[j] = x * c1 - y * s1; bi[j] = x * s1 + y * c1; }
        else for (int j = 0; j < n; j++) { f32 x = br[j] * c1 + bi[j] * s1, y = -br[j] * s1 + bi[j] * c1; br[j] = ar[j] - x; bi[j] = ai[j] - y; ar[j] += x; ai[j] += y; }
        continue;
      }
      f32 *restrict cr = br + Q * n, *restrict ci = bi + Q * n, *restrict dr = cr + Q * n, *restrict di = ci + Q * n;
      const f32 c1 = t[0], s1 = t[1], c2 = t[2], s2 = t[3], c3 = t[4], s3 = t[5];
      if (!inv) for (int j = 0; j < n; j++) {
        f32 t0r = ar[j] + cr[j], t0i = ai[j] + ci[j], t1r = ar[j] - cr[j], t1i = ai[j] - ci[j];
        f32 t2r = br[j] + dr[j], t2i = bi[j] + di[j], t3r = bi[j] - di[j], t3i = dr[j] - br[j];
        ar[j] = t0r + t2r; ai[j] = t0i + t2i;
        f32 x = t1r + t3r, y = t1i + t3i; br[j] = x * c1 - y * s1; bi[j] = x * s1 + y * c1;
        x = t0r - t2r; y = t0i - t2i; cr[j] = x * c2 - y * s2; ci[j] = x * s2 + y * c2;
        x = t1r - t3r; y = t1i - t3i; dr[j] = x * c3 - y * s3; di[j] = x * s3 + y * c3;
      } else for (int j = 0; j < n; j++) {
        f32 Br = br[j] * c1 + bi[j] * s1, Bi = bi[j] * c1 - br[j] * s1, Cr = cr[j] * c2 + ci[j] * s2, Ci = ci[j] * c2 - cr[j] * s2;
        f32 Dr = dr[j] * c3 + di[j] * s3, Di = di[j] * c3 - dr[j] * s3;
        f32 t0r = ar[j] + Cr, t0i = ai[j] + Ci, t1r = ar[j] - Cr, t1i = ai[j] - Ci, t2r = Br + Dr, t2i = Bi + Di, t3r = Di - Bi, t3i = Br - Dr;
        ar[j] = t0r + t2r; ai[j] = t0i + t2i; br[j] = t1r + t3r; bi[j] = t1i + t3i;
        cr[j] = t0r - t2r; ci[j] = t0i - t2i; dr[j] = t1r - t3r; di[j] = t1i - t3i;
      }
    }
  }
}
static void transp(f32 *a) {
  for (int y = 0; y < n; y += 16) for (int x = y; x < n; x += 16)
    for (int j = y; j < y + 16; j++) for (int i = (x == y ? j + 1 : x); i < x + 16; i++) { f32 t = a[j * n + i]; a[j * n + i] = a[i * n + j]; a[i * n + j] = t; }
}
static void fwd(void) { cols(0); transp(re); transp(im); cols(0); }
static void bwd(void) { cols(1); transp(re); transp(im); cols(1); }

// Λh exacto del estado actual (al arrancar o tras tocar h a mano)
EX("refrescar") void refrescar(void) {
  FY FX { re[y * n + x] = h[ROW(y) + x]; im[y * n + x] = 0; }
  fwd();
  f32 iN = 1.f / (n * n);
  FY FX { f32 k = lamk(kk[y] + kk[x], c4) * iN; re[y * n + x] *= k; im[y * n + x] *= k; }
  bwd();
  FY FX lam[ROW(y) + x] = re[y * n + x];
  ghost(h);
}

EX("paso") void paso(f32 dt) {
  const f32 idx = 1.f / dx, chi = K.chi, c = (1 + chi) * (1 + chi) / (chi * (2 + chi)), Sd = K.S / K.delta, id = -1.f / K.delta;
  const f32 w0 = K.w0, w1 = 2 * (1 - K.w0);
  const f32 ism = 1.f / (K.sm * K.sm), g = K.g, r1 = 1 + chi, gx = K.gx, gy = K.gy, gam0 = K.gam0, gam1 = K.gam1, ihm = 1.f / K.hm;
  // 1. pendientes en las caras → curvatura
  FY {
    const f32 *restrict H = h + ROW(y), *restrict U = H + ST, *restrict D = H - ST; f32 *restrict X = fx + ROW(y), *restrict Y = fy + ROW(y);
    FX {
      f32 hx = (H[x + 1] - H[x]) * idx, hy = (U[x] - H[x]) * idx;
      // gradiente isótropo (9 puntos): sin él las púas finas se alinean con la malla
      X[x] = hx * (10.f / 12) + (U[x + 1] - U[x] + D[x + 1] - D[x]) * idx * (1.f / 12);
      Y[x] = hy * (10.f / 12) + (U[x + 1] - H[x + 1] + U[x - 1] - H[x - 1]) * idx * (1.f / 12);
    }
  }
  ghost(fx); ghost(fy);
  // 2. presión en el instante n
  FY {
    const int o = ROW(y);
    const f32 *restrict H = h + o, *restrict X = fx + o, *restrict Y = fy + o, *restrict Yd = fy + o - ST, *restrict l = lam + o, *restrict I = il + o, *restrict B = b + o, *restrict w = W + o, *restrict pp = P + o, *restrict F = fz + o;
    f32 *restrict O = p + o;
    FX {
      f32 s = c * l[x]; s = s / sq(1 + s * s * ism);
      f32 R = r1 / (1 + chi * fexp(-s)), z = H[x] * I[x], E = 1 / (1 + z + .5f * z * z);
      f32 e = H[x] * id; e = fexp(e < -40 ? -40 : e);
      O[x] = g * H[x] + B[x] - (X[x] - X[x - 1] + Y[x] - Yd[x]) * idx + Sd * e * (w0 + w1 * (1 - e)) - E * w[x] - pp[x] * R * R / (1 + .4f * z) + F[x];
    }
  }
  ghost(p);
  // 3. lado derecho del paso implícito: −dt·div(H0·u*)
  const f32 H0 = K.hm * .8f, g0 = 1 / (1 + dt * gam0), kr = -dt * H0 * g0 * idx;
  FY {
    const int o = ROW(y); f32 *restrict X = fx + o, *restrict Y = fy + o; const f32 *restrict pc = p + o, *restrict pu = pc + ST, *restrict u = ux + o, *restrict v = uy + o;
    FX { X[x] = u[x] - dt * ((pc[x + 1] - pc[x]) * idx + gx); Y[x] = v[x] - dt * ((pu[x] - pc[x]) * idx + gy); }
  }
  ghost(fx); ghost(fy);
  FY {
    const int o = ROW(y); const f32 *restrict X = fx + o, *restrict Y = fy + o, *restrict Yd = Y - ST, *restrict H = h + o; f32 *restrict r = re + y * n, *restrict i = im + y * n;
    FX { r[x] = H[x]; i[x] = kr * (X[x] - X[x - 1] + Y[x] - Yd[x]); }
  }
  // 4. ĥ y r̂ empaquetadas. Salen q = L·δ  y  Λ(h+δ), también empaquetadas
  fwd();
  const f32 a = dt * dt * H0 * g0, iN = 1.f / (n * n), gs = g + 1.5f;
  FY {
    int ny = neg[y];
    if (ny * n < y * n) continue;
    FX {
      int i = y * n + x, j = ny * n + neg[x]; if (j < i) continue;
      f32 zr = re[i], zi = im[i], wr = re[j], wi = im[j];
      f32 Ar = .5f * (zr + wr), Ai = .5f * (zi - wi), Br = .5f * (zi + wi), Bi = .5f * (wr - zr);
      f32 kd = k2[y] + k2[x], Lk = (gs + kd) , d = 1 / (1 + a * kd * Lk), k = lamk(kk[y] + kk[x], c4) * iN; Lk *= iN;
      f32 Dr = Br * d, Di = Bi * d, Pr = Dr * Lk, Pi = Di * Lk, Qr = (Ar + Dr) * k, Qi = (Ai + Di) * k;
      re[i] = Pr - Qi; im[i] = Pi + Qr; re[j] = Pr + Qi; im[j] = Qr - Pi;
    }
  }
  bwd();
  FY { const int o = ROW(y); FX { q[o + x] = re[y * n + x]; } FX lam[o + x] = im[y * n + x]; }
  ghost(q);
  // 5. velocidad final y flujos. El líquido sólo sale de donde lo hay
  const f32 ns = K.noise * 2.3283064e-10f; f32 mu = 0;
  FY {
    const int o = ROW(y);
    f32 *restrict X = fx + o, *restrict Y = fy + o, *restrict u_ = ux + o, *restrict v_ = uy + o; const f32 *restrict Q = q + o, *restrict Qu = Q + ST, *restrict H = h + o, *restrict Hu = H + ST;
    f32 nx[NM] AL, ny[NM] AL;
    for (int x = 0; x < n; x += 4) for (int l = 0; l < 4; l++) {
      unsigned s = rs[l]; s ^= s << 13; s ^= s >> 17; s ^= s << 5; nx[x + l] = (f32)(int)s * ns; s ^= s << 13; s ^= s >> 17; s ^= s << 5; ny[x + l] = (f32)(int)s * ns; rs[l] = s;
    }
    FX {
      f32 hc = H[x], hj = H[x + 1], hf = .5f * (hc + hj), t = 1 / (hf + .5f), w = hf > .2f ? 1.f : 0.f;
      f32 u = (X[x] - dt * (Q[x + 1] - Q[x]) * idx) / (1 + dt * (gam0 + gam1 * t * t)) + w * nx[x]; u = hf > 1e-6f ? u : 0;
      f32 up = (u > 0 ? hc : hj) * 1.5f, m = hf < up ? hf : up; u_[x] = u; X[x] = u * m / (1 + m * ihm);
    }
    FX {
      f32 hc = H[x], hj = Hu[x], hf = .5f * (hc + hj), t = 1 / (hf + .5f), w = hf > .2f ? 1.f : 0.f;
      f32 u = (Y[x] - dt * (Qu[x] - Q[x]) * idx) / (1 + dt * (gam0 + gam1 * t * t)) + w * ny[x]; u = hf > 1e-6f ? u : 0;
      f32 up = (u > 0 ? hc : hj) * 1.5f, m = hf < up ? hf : up; v_[x] = u; Y[x] = u * m / (1 + m * ihm);
    }
    FX { f32 v = X[x] * X[x] + Y[x] * Y[x]; mu = v > mu ? v : mu; }
  }
  maxU = sq(mu);
  ghost(fx); ghost(fy);
  // 6. limitador: ninguna celda entrega más de lo que tiene
  const f32 r = dt * idx;
#define POS(v) ((v) > 0 ? (v) : 0)
  FY {
    const int o = ROW(y); const f32 *restrict X = fx + o, *restrict Y = fy + o, *restrict Yd = Y - ST, *restrict H = h + o; f32 *restrict O = ot + o;
    FX { f32 s = (POS(X[x]) + POS(-X[x - 1]) + POS(Y[x]) + POS(-Yd[x])) * r; f32 f = H[x] / (s + 1e-20f); O[x] = f < 1 ? f : 1; }
  }
  ghost(ot);
  FY {
    const int o = ROW(y); f32 *restrict X = fx + o, *restrict Y = fy + o; const f32 *restrict O = ot + o, *restrict Ou = O + ST;
    FX { f32 v = X[x] * r; X[x] = v * (v > 0 ? O[x] : O[x + 1]); v = Y[x] * r; Y[x] = v * (v > 0 ? O[x] : Ou[x]); }
  }
  ghost(fx); ghost(fy);
  FY {
    const int o = ROW(y); const f32 *restrict X = fx + o, *restrict Y = fy + o, *restrict Yd = Y - ST; f32 *restrict H = h + o;
    FX { f32 v = H[x] - X[x] + X[x - 1] - Y[x] + Yd[x]; H[x] = v > 0 ? v : 0; }
  }
  ghost(h);
}

EX("volumen") double volumen(void) { double s = 0; FY FX s += h[ROW(y) + x]; return s * dx * dx; }
EX("maxu") f32 maxu(void) { return maxU; }

// Campo de la malla gruesa (NC+3 nodos por lado, con uno de margen) a la fina, bicúbico B-spline
EX("campo") void campo(void) {
  const int C = NC + 3; const f32 rt = (f32)NC / n;
  f32 *src[] = {cW, cP, cI}, *dst[] = {W, P, il};
  static f32 lin[3][NM][NC + 3];
  f32 w4[4];
#define BS(t) w4[0] = (1 - t) * (1 - t) * (1 - t) / 6, w4[1] = (4 - 6 * t * t + 3 * t * t * t) / 6, w4[2] = (1 + 3 * t + 3 * t * t - 3 * t * t * t) / 6, w4[3] = t * t * t / 6
  for (int a = 0; a < 3; a++) FY {
    f32 v = (y + .5f) * rt; int j = (int)v; f32 t = v - j; BS(t);
    const f32 *s = src[a] + j * C; f32 *d = lin[a][y];
    for (int i = 0; i < C; i++) d[i] = s[i] * w4[0] + s[i + C] * w4[1] + s[i + 2 * C > C * C ? i + C : i + 2 * C] * w4[2] + (j + 3 < C ? s[i + 3 * C] : s[i + 2 * C]) * w4[3];
  }
  FX {
    f32 v = (x + .5f) * rt; int j = (int)v; f32 t = v - j; BS(t); int j3 = j + 3 < C ? j + 3 : C - 1;
    for (int a = 0; a < 3; a++) { f32 *d = dst[a] + ROW(0) + x; for (int y = 0; y < n; y++, d += ST) { const f32 *s = lin[a][y]; *d = s[j] * w4[0] + s[j + 1] * w4[1] + s[j + 2] * w4[2] + s[j3] * w4[3]; } }
  }
}
// Pendiente del montículo suavizado: hacia dónde se abren las púas
EX("monticulo") void monticulo(int pasadas) {
  const int f = n / NC; const f32 a = 1.f / (f * f), cd = L / NC;
  for (int j = 0; j < NC; j++) for (int i = 0; i < NC; i++) { f32 s = 0; for (int y = 0; y < f; y++) for (int x = 0; x < f; x++) s += h[ROW(j * f + y) + i * f + x]; cH[j * NC + i] = s * a; }
  for (int z = 0; z < pasadas; z++) {
    for (int j = 0; j < NC; j++) for (int i = 0; i < NC; i++) cT[j * NC + i] = .25f * (2 * cH[j * NC + i] + cH[j * NC + ((i + 1) & (NC - 1))] + cH[j * NC + ((i - 1) & (NC - 1))]);
    for (int j = 0; j < NC; j++) { const f32 *c = cT + j * NC, *u = cT + ((j + 1) & (NC - 1)) * NC, *d = cT + ((j - 1) & (NC - 1)) * NC; for (int i = 0; i < NC; i++) cH[j * NC + i] = .25f * (2 * c[i] + u[i] + d[i]); }
  }
  for (int j = 0; j < NC; j++) for (int i = 0; i < NC; i++) {
    cGx[j * NC + i] = (cH[j * NC + ((i + 1) & (NC - 1))] - cH[j * NC + ((i - 1) & (NC - 1))]) / (2 * cd);
    cGy[j * NC + i] = (cH[((j + 1) & (NC - 1)) * NC + i] - cH[((j - 1) & (NC - 1)) * NC + i]) / (2 * cd);
  }
}
// Máximos locales que sobresalen: x, y, altura, prominencia aproximada (Λh)
EX("picos") int picos(f32 hmin, f32 smin) {
  int c = 0;
  FY { const f32 *H = h + ROW(y), *l = lam + ROW(y); FX {
    f32 v = H[x]; if (v < hmin || l[x] < smin) continue;
    if (v <= H[x - 1] || v < H[x + 1] || v <= H[x - ST] || v < H[x + ST] || v <= H[x - ST - 1] || v <= H[x - ST + 1] || v < H[x + ST - 1] || v < H[x + ST + 1]) continue;
    if (c < 4096) { f32 *o = pk + c * 4; o[0] = (x + .5f) * dx; o[1] = (y + .5f) * dx; o[2] = v; o[3] = l[x]; c++; }
  } }
  return c;
}
// Quita (signo −) o pone líquido con un perfil redondo. Devuelve el volumen movido, exacto
EX("quitar") double quitar(f32 cx, f32 cy, f32 r, f32 frac) {
  double s = 0; int R = (int)(r / dx) + 1, X = (int)(cx / dx), Y = (int)(cy / dx);
  for (int j = Y - R; j <= Y + R; j++) for (int i = X - R; i <= X + R; i++) {
    f32 ddx = (i + .5f) * dx - cx, ddy = (j + .5f) * dx - cy, d = (ddx * ddx + ddy * ddy) / (r * r); if (d >= 1) continue;
    f32 *c = h + ROW((j + n) % n) + (i + n) % n, v = *c * (1 - frac * (1 - d)); s += (double)*c - v; *c = v;
  }
  ghost(h); return s * dx * dx;
}
EX("poner") void poner(f32 cx, f32 cy, f32 r, double vol, f32 vx, f32 vy) {
  double s = 0; int R = (int)(r / dx) + 2, X = (int)(cx / dx), Y = (int)(cy / dx);
  for (int pass = 0; pass < 2; pass++) { double k = pass ? vol / (s * dx * dx) : 0;
    for (int j = Y - R; j <= Y + R; j++) for (int i = X - R; i <= X + R; i++) {
      f32 ddx = (i + .5f) * dx - cx, ddy = (j + .5f) * dx - cy, d = 1 - (ddx * ddx + ddy * ddy) / (r * r + dx * dx); if (d <= 0) continue;
      int o = ROW((j + n) % n) + (i + n) % n; if (!pass) s += d; else { h[o] += d * k; ux[o] += vx * d; uy[o] += vy * d; }
    } }
  ghost(h);
}
EX("ptr") f32 *ptr(int i) {
  f32 *A[] = {h, ux, uy, b, W, P, il, fz, lam, (f32 *)&K, cW, cP, cI, cGx, cGy, pk, cH, p};
  return A[i];
}
