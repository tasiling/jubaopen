// 吹牛骰、騙子酒吧的立體小物（骰子、骰盅、彈巢）：距離場光線步進。gcc -O3 -march=native -ffast-math -fopenmp ray.c -lm -o ray
// 用法：ray <物件> <寬> <高> <參數1> <參數2> <輸出.rgba>；輸出是未預乘的 RGBA（uint8），每點 SS×SS 取樣
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define SS 4
typedef struct { float x, y, z; } v3;
static v3 V(float x, float y, float z) { v3 r = {x, y, z}; return r; }
static v3 add(v3 a, v3 b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); }
static v3 sub(v3 a, v3 b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); }
static v3 mul(v3 a, float k) { return V(a.x * k, a.y * k, a.z * k); }
static v3 mulv(v3 a, v3 b) { return V(a.x * b.x, a.y * b.y, a.z * b.z); }
static float dot(v3 a, v3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static float len(v3 a) { return sqrtf(dot(a, a)); }
static v3 nrm(v3 a) { return mul(a, 1 / len(a)); }
static v3 crs(v3 a, v3 b) { return V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static v3 mix3(v3 a, v3 b, float t) { return add(mul(a, 1 - t), mul(b, t)); }
static float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static float sm(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static float smin(float a, float b, float k) { float h = cl(.5f + .5f * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h); }
static float smax(float a, float b, float k) { return -smin(-a, -b, k); }
static float hash(float x, float y, float z) { float s = sinf(x * 127.1f + y * 311.7f + z * 74.7f) * 43758.5453f; return s - floorf(s); }
static float noise(v3 p) {
  float ix = floorf(p.x), iy = floorf(p.y), iz = floorf(p.z), fx = p.x - ix, fy = p.y - iy, fz = p.z - iz, r = 0;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  for (int i = 0; i < 8; i++) { int a = i & 1, b = i >> 1 & 1, c = i >> 2; r += hash(ix + a, iy + b, iz + c) * (a ? fx : 1 - fx) * (b ? fy : 1 - fy) * (c ? fz : 1 - fz); }
  return r;
}
static float fbm(v3 p) { float s = 0, a = .5f; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mul(p, 2.03f); a *= .5f; } return s; }

static int OBJ, A1; static float A2;
static __thread int mat; // 目前最近的材質
// ── 骰子：1 上 2 前 3 右，對面相加是 7 ──
static float ROT[9];
static v3 rot(const float *m, v3 p) { return V(m[0] * p.x + m[1] * p.y + m[2] * p.z, m[3] * p.x + m[4] * p.y + m[5] * p.z, m[6] * p.x + m[7] * p.y + m[8] * p.z); }
static const float PX[7][6][2] = {{{0}}, {{0, 0}}, {{-1, -1}, {1, 1}}, {{-1, -1}, {0, 0}, {1, 1}}, {{-1, -1}, {1, 1}, {-1, 1}, {1, -1}}, {{-1, -1}, {1, 1}, {-1, 1}, {1, -1}, {0, 0}}, {{-1, -1}, {-1, 0}, {-1, 1}, {1, -1}, {1, 0}, {1, 1}}};
static float die(v3 p) {
  p = rot(ROT, p); v3 q = V(fabsf(p.x) - .60f, fabsf(p.y) - .60f, fabsf(p.z) - .60f);
  float d = len(V(fmaxf(q.x, 0), fmaxf(q.y, 0), fmaxf(q.z, 0))) + fminf(fmaxf(q.x, fmaxf(q.y, q.z)), 0) - .25f;
  d = smax(d, len(p) - 1.215f, .10f); mat = 0;
  int f; float a, b, h; float ax = fabsf(p.x), ay = fabsf(p.y), az = fabsf(p.z);
  if (az >= ax && az >= ay) { f = p.z > 0 ? 1 : 6; a = p.x; b = p.y; h = az; } else if (ax >= ay) { f = p.x > 0 ? 3 : 4; a = p.y; b = p.z; h = ax; } else { f = p.y < 0 ? 2 : 5; a = p.x; b = p.z; h = ay; }
  float big = f == 1 ? .335f : A2 > 0 ? .185f : .168f, g = f == 6 || f == 4 || f == 5 ? .43f : .42f, dep = f == 1 ? .15f : .085f;
  for (int i = 0; i < f; i++) {
    float sx = PX[f][i][0] * g, sy = PX[f][i][1] * (f == 6 ? .47f : g), r = (big * big + dep * dep) / (2 * dep); // 淺碗
    float s = len(V(a - sx, b - sy, h - (.85f + r - dep))) - r; if (-s > d) { d = -s; mat = f == 1 || f == 4 ? 2 : 1; }
  }
  return d * .9f;
}
// ── 骰盅：倒扣的皮革杯，上窄下寬 ──
static float cup(v3 p) {
  float r = sqrtf(p.x * p.x + p.y * p.y), t = cl((p.z + 1.12f) / 2.24f, 0, 1), R = .98f - .26f * t; float d = smax((r - R) * .985f, fabsf(p.z) - 1.12f, .16f); mat = 3;
  float b1 = fmaxf(fabsf(r - (.98f - .26f * .055f)) - .055f, fabsf(p.z + 1.02f) - .115f) - .02f; if (b1 < d) { d = b1; mat = 4; }
  float zz = .80f, b2 = fmaxf(fabsf(r - (.98f - .26f * ((zz + 1.12f) / 2.24f))) - .03f, fabsf(p.z - zz) - .045f) - .015f; if (b2 < d) { d = b2; mat = 4; }
  float tp = fmaxf(r - .40f, fabsf(p.z - 1.115f) - .02f) - .02f; if (tp < d) { d = tp; mat = 4; }
  return d * .9f;
}
// ── 彈巢（從後面看）：六個彈膛，A1 是已經用掉幾格（從正上方開始順時針）──
static float cyl(v3 p) {
  float r = sqrtf(p.x * p.x + p.y * p.y), d = smax(r - 1.f, fabsf(p.z) - .5f, .07f); mat = 5;
  for (int i = 0; i < 6; i++) { float a = (i * 60 + 30) * .0174533f, x = p.x - sinf(a) * 1.18f, y = p.y - cosf(a) * 1.18f; d = smax(d, .265f - sqrtf(x * x + y * y), .05f); }
  d = smax(d, .13f - fmaxf(r, 0) , .03f); // 中心軸孔
  float ax = fmaxf(r - .095f, fabsf(p.z) - .47f) - .02f;
  float ringg = fabsf(sqrtf((r - .30f) * (r - .30f) + (p.z - .5f) * (p.z - .5f))) - .022f; d = smax(d, -ringg, .01f);
  for (int i = 0; i < 6; i++) {
    float a = i * 60 * .0174533f, x = p.x - sinf(a) * .615f, y = p.y - cosf(a) * .615f, q = sqrtf(x * x + y * y);
    d = smax(d, .232f - q, .025f);
    if (i >= A1) { // 還沒用的：黃銅彈殼底
      float c = smax(q - .222f, fabsf(p.z) - .475f, .025f); float gv = sqrtf((q - .165f) * (q - .165f) + (p.z - .475f) * (p.z - .475f)) - .014f; c = smax(c, -gv, .01f); float pr = sqrtf((q - .082f) * (q - .082f) + (p.z - .475f) * (p.z - .475f)) - .015f; c = smax(c, -pr, .01f);
      if (c < d) { d = c; mat = q < .08f ? 7 : 6; }
    } else { float c = fmaxf(q - .235f, fabsf(p.z + .3f) - .1f); if (c < d) { d = c; mat = 8; } }
  }
  if (ax < d) { d = ax; mat = 5; }
  return d * .85f;
}
static float map(v3 p) { return OBJ == 0 ? die(p) : OBJ == 1 ? cup(p) : cyl(p); }
static v3 grad(v3 p) { float e = .0022f; return nrm(V(map(V(p.x + e, p.y, p.z)) - map(V(p.x - e, p.y, p.z)), map(V(p.x, p.y + e, p.z)) - map(V(p.x, p.y - e, p.z)), map(V(p.x, p.y, p.z + e)) - map(V(p.x, p.y, p.z - e)))); }
static v3 UPv, RTv, FWv; // 相機座標，環境光照鏡頭方向算
// 棚燈：左上大柔光箱、右邊窄條、下面暖色地板反光
static v3 env(v3 d) {
  float x = dot(d, RTv), y = dot(d, UPv), z = -dot(d, FWv);
  v3 c = mix3(V(.05f, .035f, .03f), V(.30f, .29f, .31f), sm(-.6f, .9f, y));
  c = add(c, mul(V(1.0f, .96f, .88f), 2.1f * sm(.62f, .84f, dot(V(x, y, z), nrm(V(-.55f, .72f, .52f)))))); c = add(c, mul(V(1.f, .82f, .58f), 1.1f * sm(.80f, .93f, dot(V(x, y, z), nrm(V(.88f, .12f, .4f))))));
  c = add(c, mul(V(.55f, .26f, .10f), .55f * sm(-.1f, -.9f, y))); return c;
}
static v3 shade(v3 p, v3 rd, v3 n, int m) {
  float ao = 1, ks = 1; for (int i = 1; i <= 5; i++) { float h = .05f * i; float dd = map(add(p, mul(n, h))) / .9f; ao -= (h - dd) * ks * 1.7f; ks *= .72f; } ao = cl(ao, .12f, 1);
  v3 al; float rough = .3f, metal = 0, f0 = .04f, clear = 0;
  if (m == 0) { al = V(.80f, .765f, .68f); f0 = .055f; clear = .8f; }
  else if (m == 1) { al = V(.035f, .045f, .10f); clear = .6f; }
  else if (m == 2) { al = V(.72f, .035f, .03f); clear = .6f; }
  else if (m == 3) { float t = cl((p.z + 1.12f) / 2.24f, 0, 1), an = atan2f(p.y, p.x), f = fbm(V(an * 9, p.z * 11, 3)), g2 = fbm(V(an * 34, p.z * 40, 9)); al = mul(V(.34f, .018f, .022f), .30f + .80f * f + .35f * g2); n = nrm(add(n, mul(V(noise(V(an * 60, p.z * 70, 1)) - .5f, noise(V(an * 60, p.z * 70, 5)) - .5f, noise(V(an * 60, p.z * 70, 8)) - .5f), .17f))); f0 = .045f; clear = .42f; (void)t; rough = .5f;
    // 縫線：直的一道和上下各一圈
    float st = fmodf(fabsf(p.z * 9), 1), s1 = fabsf(fabsf(an + 1.95f) - .052f); if (s1 < .017f && st < .62f && fabsf(p.z) < .7f) { al = V(.95f, .74f, .36f); clear = .1f; } if (fabsf(an + 1.95f) < .013f) al = mul(al, .3f); }
  else if (m == 4 || m == 6) { al = m == 4 ? V(1.0f, .70f, .27f) : V(1.0f, .71f, .30f); metal = 1; }
  else if (m == 7) { al = V(1.0f, .84f, .55f); metal = 1; }
  else if (m == 5) { al = V(.46f, .48f, .54f); metal = 1; float a = atan2f(p.y, p.x), r = sqrtf(p.x * p.x + p.y * p.y); float br = (noise(V(r * 90, a * 2, 1)) - .5f) * .09f; n = nrm(add(n, V(br * p.x / (r + .01f), br * p.y / (r + .01f), 0))); }
  else { al = V(.012f, .010f, .010f); }
  v3 r = sub(rd, mul(n, 2 * dot(rd, n))), c; float nv = cl(-dot(rd, n), 0, 1), fr = f0 + (1 - f0) * powf(1 - nv, 5);
  v3 L = nrm(add(add(mul(UPv, .74f), mul(RTv, -.52f)), mul(FWv, -.62f))), L2 = nrm(add(mul(RTv, .85f), mul(FWv, -.35f))); if (m == 3) f0 = .05f;
  if (metal > 0) { c = mulv(env(r), al);
    if (OBJ == 2 && n.z > .8f) { // 車床紋：正面的亮帶像唱片一樣呈扇形
      float a = atan2f(p.y, p.x), rr = sqrtf(p.x * p.x + p.y * p.y); if (m == 6 || m == 7) for (int i = 0; i < 6; i++) { float b = i * 60 * .0174533f, x = p.x - sinf(b) * .615f, y = p.y - cosf(b) * .615f; if (x * x + y * y < .06f) a = atan2f(y, x); }
      float w = powf(fabsf(cosf(a - 2.2f)), 9) * 1.5f + powf(fabsf(cosf(a - .95f)), 22) * .8f + powf(fabsf(cosf(a + .35f)), 30) * .5f; c = add(mul(c, .55f), mul(al, w * (.85f + .3f * noise(V(rr * 120, 0, 2)))));
    } c = add(c, mul(al, .10f + .22f * cl(dot(n, L), 0, 1))); c = mul(c, .35f + .65f * ao); float sp = powf(cl(dot(r, L), 0, 1), 40); c = add(c, mul(V(1, .96f, .86f), sp * .9f)); }
  else {
    float df = cl(dot(n, L) * .72f + .28f, 0, 1), d2 = cl(dot(n, L2), 0, 1), up = .5f + .5f * dot(n, UPv);
    v3 li = add(add(mul(V(1.0f, .965f, .90f), 1.02f * df), mul(V(1.f, .74f, .45f), .20f * d2)), mul(V(.30f, .27f, .27f), .35f + .65f * up)); c = mul(mulv(al, li), .28f + .72f * ao);
    if (m == 0) c = add(c, mul(V(.10f, .045f, .02f), powf(1 - nv, 2) * .6f)); // 象牙邊緣透一點暖光
    c = add(c, mul(env(r), fr * clear * 1.25f * (.4f + .6f * ao))); float sp = powf(cl(dot(r, L), 0, 1), m == 3 ? 16 : 90); c = add(c, mul(V(1, .97f, .9f), sp * (m == 3 ? .16f : .55f) * (clear > 0 ? 1 : 0)));
  }
  return c;
}
static float tone(float x) { x = cl(x, 0, 9); x = (x * (2.51f * x + .03f)) / (x * (2.43f * x + .59f) + .14f); return powf(cl(x, 0, 1), 1 / 2.2f); }
int main(int c, char **v) {
  OBJ = !strcmp(v[1], "die") ? 0 : !strcmp(v[1], "cup") ? 1 : 2; int W = atoi(v[2]), H = atoi(v[3]); A1 = atoi(v[4]); A2 = atof(v[5]);
  float yaw = c > 7 ? atof(v[7]) : 0, el = c > 8 ? atof(v[8]) : 60, zoom = c > 9 ? atof(v[9]) : 1;
  if (OBJ == 0) { // 把點數 A1 轉到上面，再轉 yaw
    static const float U[7][9] = {{0}, {1, 0, 0, 0, 1, 0, 0, 0, 1}, {1, 0, 0, 0, 0, -1, 0, 1, 0}, {0, 0, 1, 0, 1, 0, -1, 0, 0}, {0, 0, -1, 0, 1, 0, 1, 0, 0}, {1, 0, 0, 0, 0, 1, 0, -1, 0}, {1, 0, 0, 0, -1, 0, 0, 0, -1}};
    float y = yaw * .0174533f, C = cosf(y), S = sinf(y), Y[9] = {C, S, 0, -S, C, 0, 0, 0, 1}; for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) { ROT[i * 3 + j] = 0; for (int k = 0; k < 3; k++) ROT[i * 3 + j] += U[A1][i * 3 + k] * Y[k * 3 + j]; }
  }
  float e = el * .0174533f, D = OBJ == 2 ? 9 : 8; v3 ro = V(0, -cosf(e) * D, sinf(e) * D), ta = V(0, 0, OBJ == 1 ? -.06f : 0); FWv = nrm(sub(ta, ro)); v3 wu = el > 89 ? V(0, 1, 0) : V(0, 0, 1); RTv = nrm(crs(FWv, wu)); UPv = crs(RTv, FWv);
  float half = (OBJ == 0 ? 1.27f : OBJ == 1 ? 1.50f : 1.09f) / zoom; unsigned char *o = calloc(W * H, 4);
#pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    v3 s = V(0, 0, 0); int hit = 0;
    for (int k = 0; k < SS * SS; k++) {
      float u = ((x + ((k % SS) + .5f) / SS) / W * 2 - 1) * half * W / (float)H, w = (1 - (y + ((k / SS) + .5f) / SS) / H * 2) * half; v3 rd = nrm(add(mul(FWv, D), add(mul(RTv, u), mul(UPv, w)))); float t = D - 2.6f; int m = 0, ok = 0;
      for (int i = 0; i < 160 && t < D + 2.8f; i++) { float d = map(add(ro, mul(rd, t))); if (d < .0011f) { m = mat; ok = 1; break; } t += d; }
      if (!ok) continue; v3 p = add(ro, mul(rd, t)), n = grad(p); map(p); m = mat; v3 cc = shade(p, rd, n, m); hit++; s = add(s, V(tone(cc.x), tone(cc.y), tone(cc.z)));
    }
    if (hit) { unsigned char *q = o + (y * W + x) * 4; q[0] = s.x / hit * 255 + .5f; q[1] = s.y / hit * 255 + .5f; q[2] = s.z / hit * 255 + .5f; q[3] = hit * 255 / (SS * SS); }
  }
  FILE *f = fopen(v[6], "wb"); fwrite(o, 4, W * H, f); fclose(f); return 0;
}
