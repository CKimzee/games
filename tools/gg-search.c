// Garage Getaway layout search (fast part of tools/build-garage-levels.js).
// For a stage's rules, it makes random garages and keeps changing them to raise the HARDEST start:
// it maps every arrangement the cars can reach and finds the one farthest from solved (an idea from
// Michael Fogleman's Rush Hour study). Prints one layout per line as JSON, already placed at that hardest start.
// Build: gcc -O3 -march=native -o /tmp/gg-search tools/gg-search.c
// Run:   /tmp/gg-search gates colors order spots lo hi seconds seed
// Same rules as garage-getaway/engine.js.
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <time.h>

#define N 6
#define MAXV 18
#define LIMIT 60000

typedef struct { int col, len, h, r, c; } Veh;
typedef struct { int nv; Veh v[MAXV]; int ng; char gs[4]; int gi[4]; int order, spots, nq, q[6]; } Level;

static uint64_t rs;
static double R(void) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return (rs >> 11) * (1.0 / 9007199254740992.0); }
static int RI(int n) { return (int)(R() * n); }

// ---------- rules ----------
static int glo[MAXV], ghi[MAXV], byColor[6];
static void prepare(const Level *L) {
  for (int i = 0; i < L->nv; i++) {
    glo[i] = ghi[i] = 0; const Veh *v = &L->v[i]; if (v->col < 0) continue; byColor[v->col] = i;
    for (int g = 0; g < L->ng; g++) { char s = L->gs[g]; int idx = L->gi[g];
      if (v->h && v->r == idx) { if (s == 'L') glo[i] = 1; if (s == 'R') ghi[i] = 1; }
      if (!v->h && v->c == idx) { if (s == 'T') glo[i] = 1; if (s == 'B') ghi[i] = 1; } }
  }
}
typedef struct { int8_t p[MAXV + 1]; } St; // p[nv] = k
static uint64_t enc(const St *s, int nv) { uint64_t x = (uint64_t)s->p[nv]; for (int i = 0; i < nv; i++) x = (x << 3) | (uint64_t)(s->p[i] + 1); return x | (1ULL << 63); }
static void dec(uint64_t x, St *s, int nv) { for (int i = nv - 1; i >= 0; i--) { s->p[i] = (int8_t)((x & 7) - 1); x >>= 3; } s->p[nv] = (int8_t)(x & 7); }
static int solvedSt(const Level *L, const St *s) {
  if (L->order) return s->p[L->nv] >= L->nq;
  for (int i = 0; i < L->nv; i++) if (L->v[i].col >= 0 && s->p[i] >= 0) return 0;
  return 1;
}
// successors
static int succ(const Level *L, const St *s, St *out) {
  int8_t g[N * N]; memset(g, -1, sizeof g); int nv = L->nv, exited = 0, no = 0, k = s->p[nv];
  for (int i = 0; i < nv; i++) { int p = s->p[i]; if (p < 0) { if (L->v[i].col >= 0) exited++; continue; } const Veh *v = &L->v[i];
    for (int j = 0; j < v->len; j++) g[v->h ? v->r * N + p + j : (p + j) * N + v->c] = (int8_t)i; }
  for (int i = 0; i < nv; i++) {
    int p = s->p[i]; if (p < 0) continue; const Veh *v = &L->v[i]; int len = v->len;
#define AT(q) (v->h ? g[v->r * N + (q)] : g[(q) * N + v->c])
    int lo = p, hi = p;
    while (lo - 1 >= 0 && AT(lo - 1) == -1) lo--;
    while (hi + len < N && AT(hi + len) == -1) hi++;
    for (int q = lo; q <= hi; q++) if (q != p) { out[no] = *s; out[no].p[i] = (int8_t)q; no++; }
    if (v->col >= 0 && ((glo[i] && lo == 0) || (ghi[i] && hi + len == N))) {
      if (L->order && !(L->q[k] == v->col || exited - k < L->spots)) continue;
      St ns = *s; ns.p[i] = -1;
      if (L->order) { int kk = k; while (kk < L->nq && ns.p[byColor[L->q[kk]]] == -1) kk++; ns.p[nv] = (int8_t)kk; }
      out[no++] = ns;
    }
  }
  return no;
}

// ---------- map everything reachable; distance to solved ----------
static uint64_t *hkeys; static int32_t *hval; static uint32_t hmask;
static uint64_t *skeys; static int32_t *eFrom, *eTo, *rStart, *rList, *dist, *queue; static long ecap;
static int64_t hfind(uint64_t k) { uint32_t h = (uint32_t)((k * 0x9E3779B97F4A7C15ULL) >> 40) & hmask; while (hkeys[h]) { if (hkeys[h] == k) return h; h = (h + 1) & hmask; } return -1 - (int64_t)h; }
// returns hardest distance among start arrangements (all parked), and its state; -1 if too big or unsolvable
static long nHard = 0, maxSeen = 0; static int startDist = -1, lastGap = 0;
static int hardest(const Level *L, St *best, int *nstates) {
  prepare(L); nHard++;
  memset(hkeys, 0, sizeof(uint64_t) * (hmask + 1));
  int nv = L->nv; St s0; for (int i = 0; i < nv; i++) s0.p[i] = (int8_t)(L->v[i].h ? L->v[i].c : L->v[i].r); s0.p[nv] = 0;
  int S = 0; long ne = 0; uint64_t k0 = enc(&s0, nv); int64_t f = hfind(k0); hkeys[-1 - f] = k0; hval[-1 - f] = 0; skeys[S++] = k0;
  St cur, out[64];
  for (int a = 0; a < S; a++) {
    dec(skeys[a], &cur, nv);
    int no = succ(L, &cur, out);
    for (int j = 0; j < no; j++) {
      uint64_t k = enc(&out[j], nv); int64_t h = hfind(k); int b;
      if (h < 0) { if (S >= LIMIT) return -1; b = S; hkeys[-1 - h] = k; hval[-1 - h] = b; skeys[S++] = k; } else b = hval[h];
      if (ne >= ecap) return -1;
      eFrom[ne] = a; eTo[ne] = b; ne++;
    }
  }
  memset(rStart, 0, sizeof(int32_t) * (S + 1));
  for (long e = 0; e < ne; e++) rStart[eTo[e] + 1]++;
  for (int i = 0; i < S; i++) rStart[i + 1] += rStart[i];
  int32_t *fillp = queue; memcpy(fillp, rStart, sizeof(int32_t) * S);
  for (long e = 0; e < ne; e++) rList[fillp[eTo[e]]++] = eFrom[e];
  int qh = 0, qt = 0;
  for (int i = 0; i < S; i++) { dec(skeys[i], &cur, nv); dist[i] = -1; if (solvedSt(L, &cur)) { dist[i] = 0; queue[qt++] = i; } }
  while (qh < qt) { int b = queue[qh++]; for (int r = rStart[b]; r < rStart[b + 1]; r++) { int a = rList[r]; if (dist[a] < 0) { dist[a] = dist[b] + 1; queue[qt++] = a; } } }
  int hb = -1, hi = -1;
  for (int i = 0; i < S; i++) {
    if (dist[i] <= hb) continue; dec(skeys[i], &cur, nv);
    int ok = cur.p[nv] == 0; for (int j = 0; ok && j < nv; j++) if (cur.p[j] < 0) ok = 0;
    if (ok) { hb = dist[i]; hi = i; }
  }
  if (hi < 0) return -1;
  startDist = dist[0];
  dec(skeys[hi], best, nv); *nstates = S;
  return hb;
}

// Fewest moves from state s if the line order didn't matter (to measure how much the line adds)
static uint64_t *nk; static uint32_t nmask; static uint64_t *nq;
static int freeDist(const Level *L0, const St *s0) {
  Level L = *L0; L.order = 0; prepare(&L);
  memset(nk, 0, sizeof(uint64_t) * (nmask + 1));
  int nv = L.nv; St cur, out[64]; uint64_t k0 = enc(s0, nv);
  if (solvedSt(&L, s0)) return 0;
  int head = 0, tail = 0, depth = 0, layerEnd;
  #define NPUT(k) do { uint32_t h = (uint32_t)(((k) * 0x9E3779B97F4A7C15ULL) >> 40) & nmask; while (nk[h] && nk[h] != (k)) h = (h + 1) & nmask; if (nk[h]) break; nk[h] = (k); nq[tail++] = (k); } while (0)
  NPUT(k0); layerEnd = tail;
  while (head < tail) {
    dec(nq[head++], &cur, nv);
    int no = succ(&L, &cur, out);
    for (int j = 0; j < no; j++) { if (solvedSt(&L, &out[j])) { prepare(L0); return depth + 1; } uint64_t k = enc(&out[j], nv); if (tail >= LIMIT) { prepare(L0); return -1; } NPUT(k); }
    if (head == layerEnd) { depth++; layerEnd = tail; }
  }
  prepare(L0); return -1;
}

// ---------- making and changing garages (same ideas as the JS builder) ----------
static int occ[N * N];
static void occFor(const Level *L, int skip) { memset(occ, 0, sizeof occ); for (int i = 0; i < L->nv; i++) { if (i == skip) continue; const Veh *v = &L->v[i]; for (int j = 0; j < v->len; j++) occ[v->h ? v->r * N + v->c + j : (v->r + j) * N + v->c] = 1; } }
static int fits(int len, int h, int r, int c) { for (int j = 0; j < len; j++) { int rr = h ? r : r + j, cc = h ? c + j : c; if (rr < 0 || cc < 0 || rr >= N || cc >= N || occ[rr * N + cc]) return 0; } return 1; }
static int gateUsed(const Level *L, int g) { char s = L->gs[g]; int idx = L->gi[g];
  for (int i = 0; i < L->nv; i++) { const Veh *v = &L->v[i]; if (v->col < 0) continue; if ((s == 'L' || s == 'R') ? (v->h && v->r == idx) : (!v->h && v->c == idx)) return 1; } return 0; }
static int lockedLine(const Level *L) {
  for (int r = 0; r < N; r++) { int c = 0; for (int i = 0; i < L->nv; i++) if (L->v[i].h && L->v[i].r == r) c += L->v[i].len; if (c == N) return 1; }
  for (int cc = 0; cc < N; cc++) { int c = 0; for (int i = 0; i < L->nv; i++) if (!L->v[i].h && L->v[i].c == cc) c += L->v[i].len; if (c == N) return 1; }
  return 0;
}
static int addGray(Level *L) {
  if (L->nv >= MAXV) return 0;
  occFor(L, -1); int len = R() < 0.3 ? 3 : 2, h = R() < 0.5;
  int r = RI(h ? N : N - len + 1), c = RI(h ? N - len + 1 : N);
  if (fits(len, h, r, c)) { L->v[L->nv++] = (Veh){ -1, len, h, r, c }; return 1; } return 0;
}
static int addBlocker(Level *L) {
  if (L->nv >= MAXV) return 0;
  int cols[MAXV], nc = 0; for (int i = 0; i < L->nv; i++) if (L->v[i].col >= 0) cols[nc++] = i;
  Veh *v = &L->v[cols[RI(nc)]]; int along = RI(N), r = v->h ? v->r : along, c = v->h ? along : v->c;
  int len = R() < 0.4 ? 3 : 2, h = !v->h, off = RI(len), r0 = h ? r : r - off, c0 = h ? c - off : c;
  occFor(L, -1); if (fits(len, h, r0, c0)) { L->v[L->nv++] = (Veh){ -1, len, h, r0, c0 }; return 1; } return 0;
}
static int randomLevel(Level *L, int ngates, int ncolors, int order, int spots) {
  memset(L, 0, sizeof *L); int used[12] = {0};
  while (L->ng < ngates) { char side = "LRTB"[RI(4)]; int idx = RI(N), line = (side == 'L' || side == 'R' ? 0 : 6) + idx;
    if (used[line]) continue; used[line] = 1; L->gs[L->ng] = side; L->gi[L->ng] = idx; L->ng++; }
  int pal[6] = {0, 1, 2, 3, 4, 5}; for (int i = 5; i > 0; i--) { int j = RI(i + 1), t = pal[i]; pal[i] = pal[j]; pal[j] = t; }
  for (int ci = 0; ci < ncolors; ci++) {
    int ok = 0;
    for (int tries = 0; tries < 50 && !ok; tries++) {
      int g = RI(L->ng), h = (L->gs[g] == 'L' || L->gs[g] == 'R'), idx = L->gi[g], len = R() < 0.25 ? 3 : 2, along = RI(N - len + 1);
      int r = h ? idx : along, c = h ? along : idx; occFor(L, -1);
      if (fits(len, h, r, c)) { L->v[L->nv++] = (Veh){ pal[ci], len, h, r, c }; ok = 1; }
    }
    if (!ok) return 0;
  }
  for (int g = 0; g < L->ng; g++) if (!gateUsed(L, g)) return 0;
  int want = 6 + RI(5); for (int t = 0; t < 200 && L->nv < ncolors + want; t++) addGray(L);
  L->order = order;
  if (order) { L->nq = ncolors; for (int i = 0; i < ncolors; i++) L->q[i] = pal[i];
    for (int i = ncolors - 1; i > 0; i--) { int j = RI(i + 1), t = L->q[i]; L->q[i] = L->q[j]; L->q[j] = t; } L->spots = spots; }
  return 1;
}
static void mutate(Level *L) {
  int grays[MAXV], ng = 0; for (int i = 0; i < L->nv; i++) if (L->v[i].col < 0) grays[ng++] = i;
  double roll = R();
  if (roll < 0.3) { if (!addBlocker(L)) addGray(L); }
  else if (roll < 0.45 || !ng) addGray(L);
  else if (roll < 0.6) { int i = grays[RI(ng)]; L->v[i] = L->v[--L->nv]; }
  else { int i = (R() < 0.75 && ng) ? grays[RI(ng)] : RI(L->nv); Veh v = L->v[i]; occFor(L, i); int sh = RI(N);
    Veh nv = v.h ? (Veh){ v.col, v.len, 1, v.r, sh } : (Veh){ v.col, v.len, 0, sh, v.c };
    if (fits(nv.len, nv.h, nv.r, nv.c)) L->v[i] = nv; }
}
// Put vehicles where state s has them
static void placeAt(Level *L, const St *s) { for (int i = 0; i < L->nv; i++) { if (L->v[i].h) L->v[i].c = s->p[i]; else L->v[i].r = s->p[i]; } }
// Fogleman's "minimal": drop parked cars that don't matter (same moves from this start, and it stays the hardest start)
static void makeMinimal(Level *L, int h) {
  for (int changed = 1; changed;) {
    changed = 0;
    for (int i = 0; i < L->nv; i++) {
      if (L->v[i].col >= 0) continue;
      Level c = *L; // keep vehicle order stable: shift instead of swap
 memmove(&c.v[i], &c.v[i + 1], sizeof(Veh) * (c.nv - i - 1)); c.nv--;
      St b; int S; int hh = hardest(&c, &b, &S);
      if (hh == h && startDist == h) { *L = c; changed = 1; break; }
    }
  }
}
static void printLevel(const Level *L, const St *s, int hmoves, int S) {
  printf("{\"n\":6,\"g\":["); for (int g = 0; g < L->ng; g++) printf("%s\"%c%d\"", g ? "," : "", L->gs[g], L->gi[g]);
  printf("],\"v\":[");
  for (int i = 0; i < L->nv; i++) { const Veh *v = &L->v[i]; int r = v->h ? v->r : s->p[i], c = v->h ? s->p[i] : v->c;
    printf("%s[%d,%d,%d,%d,%d]", i ? "," : "", v->col, v->len, v->h, r, c); }
  printf("],\"o\":%d", L->order);
  if (L->order) { printf(",\"q\":["); for (int i = 0; i < L->nq; i++) printf("%s%d", i ? "," : "", L->q[i]); printf("],\"s\":%d", L->spots); }
  printf(",\"h\":%d,\"gap\":%d,\"states\":%d}\n", hmoves, lastGap, S); fflush(stdout);
}

int main(int argc, char **argv) {
  if (argc < 9) { fprintf(stderr, "usage: gates colors order spots lo hi seconds seed\n"); return 1; }
  int ngates = atoi(argv[1]), ncol = atoi(argv[2]), order = atoi(argv[3]), spots = atoi(argv[4]), lo = atoi(argv[5]), hi = atoi(argv[6]);
  double secs = atof(argv[7]); int minGap = argc > 9 ? atoi(argv[9]) : 0; double gapW = argc > 10 ? atof(argv[10]) : 0; rs = 88172645463325252ULL ^ ((uint64_t)atoll(argv[8]) * 0x9E3779B97F4A7C15ULL); for (int i = 0; i < 10; i++) R();
  hmask = (1u << 18) - 1; hkeys = calloc(hmask + 1, 8); hval = malloc(4 * (hmask + 1));
  skeys = malloc(8 * (LIMIT + 1)); ecap = 40L * LIMIT; eFrom = malloc(4 * ecap); eTo = malloc(4 * ecap); rList = malloc(4 * ecap);
  nmask = (1u << 18) - 1; nk = calloc(nmask + 1, 8); nq = malloc(8 * (LIMIT + 1));
  rStart = malloc(4 * (LIMIT + 2)); dist = malloc(4 * (LIMIT + 1)); queue = malloc(4 * (LIMIT + 1));
  struct timespec t0, t; clock_gettime(CLOCK_MONOTONIC, &t0);
#define ELAPSED() (clock_gettime(CLOCK_MONOTONIC, &t), (t.tv_sec - t0.tv_sec) + (t.tv_nsec - t0.tv_nsec) / 1e9)
  while (ELAPSED() < secs) {
    int cap = lo + RI(hi - lo + 1);
    Level cur; if (!randomLevel(&cur, ngates, ncol, order, spots) || lockedLine(&cur)) continue;
    St best; int S; int h = hardest(&cur, &best, &S); if (h < 0) continue;
    if (h > cap) continue;
    int g = order && gapW > 0 ? h - freeDist(&cur, &best) : 0; if (g > h) g = 0;
    double f = h + gapW * (g < 6 ? g : 6);
    Level top = cur; St topSt = best; int topH = h, topS = S, topG = g; double topF = f;   // best seen this restart
    for (int stuck = 0; stuck < (gapW > 0 ? 700 : 1500) && ELAPSED() < secs; stuck++) {
      if (topH >= cap && (gapW == 0 || topG >= 3)) break;
      Level cand = cur; mutate(&cand); if (R() < 0.3) mutate(&cand); if (lockedLine(&cand)) continue;
      St b2; int S2; int h2 = hardest(&cand, &b2, &S2);
      if (h2 < 0 || h2 > cap) continue;
      int g2 = order && gapW > 0 ? h2 - freeDist(&cand, &b2) : 0; if (g2 > h2) g2 = 0;
      double f2 = h2 + gapW * (g2 < 6 ? g2 : 6);
      if (f2 >= f || (f2 >= f - 1 && R() < 0.25) || (f2 >= f - 2 && R() < 0.05)) { cur = cand; h = h2; best = b2; S = S2; g = g2; f = f2; }
      if (f > topF) { top = cur; topSt = best; topH = h; topS = S; topG = g; topF = f; stuck = 0; }
    }
    cur = top; best = topSt; h = topH; S = topS; g = topG;
    if (h < lo || g < minGap) continue;
    placeAt(&cur, &best); makeMinimal(&cur, h);
    for (int i = 0; i < cur.nv; i++) best.p[i] = (int8_t)(cur.v[i].h ? cur.v[i].c : cur.v[i].r); best.p[cur.nv] = 0;
    hardest(&cur, &best, &S);
    if (order) { int fd = freeDist(&cur, &best); g = fd >= 0 ? h - fd : 0; }
    if (g < minGap) continue;
    lastGap = g;
    if (h > maxSeen) maxSeen = h;
    if (getenv("GGDEBUG")) fprintf(stderr, "restart end h=%d cap=%d maps=%ld t=%.0f best=%ld\n", h, cap, nHard, ELAPSED(), maxSeen);
    if (h >= lo) printLevel(&cur, &best, h, S);
  }
  return 0;
}
