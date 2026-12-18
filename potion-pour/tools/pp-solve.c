// Potion Pour solver: exact fewest pours (A*) and how forgiving a level is (dead ends).
// Rules as in potion-pour/index.html: vials hold 4; pour the top run onto a matching top or into an empty vial,
// as much as fits. Solved when every vial is empty or full of one color.
//
// Why exact: finding a shortest sorting sequence is NP-complete even for simple deals (Ito et al., "Sorting Balls and
// Water", 2022), so a quick search can report more moves than the true minimum.
//
// Build: gcc -O3 -march=native -o /tmp/pp-solve potion-pour/tools/pp-solve.c
// Input lines: "v1|v2|...|vk" where each vial is a string of color digits/letters bottom to top (empty = nothing),
//              e.g. "0021|2010|2121||"
// Output per line: optimal reachable deadShare trapFirst firstMoves pathTraps
//   optimal    fewest pours (-1 unsolvable, -2 search too big)
//   reachable  states reachable from the start (capped)
//   deadShare  share of reachable states from which the puzzle can no longer be solved
//   trapFirst  opening pours that lead to a dead end, out of firstMoves
//   pathTraps  average share of dead-end pours offered along one best solution
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

#define CAP 4
#define MAXV 16
#define LIMIT 2500000

typedef struct { uint16_t v[MAXV]; } St; // each vial: 4 nibbles, 0 = empty slot, color+1 otherwise (bottom in low nibble)
static int NV;

static inline int vlen(uint16_t v) { int n = 0; while (n < CAP && ((v >> (4 * n)) & 15)) n++; return n; }
static inline int vtop(uint16_t v, int n) { return n ? (v >> (4 * (n - 1))) & 15 : 0; }
static inline int topRun(uint16_t v, int n) { if (!n) return 0; int c = vtop(v, n), k = 0; for (int i = n - 1; i >= 0 && ((v >> (4 * i)) & 15) == c; i--) k++; return k; }
static int cmp16(const void *a, const void *b) { return (int)*(const uint16_t *)a - (int)*(const uint16_t *)b; }
static void canon(St *s) { qsort(s->v, NV, 2, cmp16); }
static int solved(const St *s) { for (int i = 0; i < NV; i++) { uint16_t v = s->v[i]; int n = vlen(v); if (n == 0) continue; if (n != CAP || topRun(v, n) != CAP) return 0; } return 1; }
static int runsLeft(const St *s) { int runs = 0, seen = 0; for (int i = 0; i < NV; i++) { uint16_t v = s->v[i]; int n = vlen(v); for (int j = 0; j < n; j++) { int c = (v >> (4 * j)) & 15; seen |= 1 << c; if (j == 0 || c != ((v >> (4 * (j - 1))) & 15)) runs++; } } return runs - __builtin_popcount(seen); }
// all pours from s (skipping pointless ones: a whole one-color vial into an empty vial)
static int moves(const St *s, St *out) {
  int k = 0;
  for (int a = 0; a < NV; a++) { uint16_t A = s->v[a]; int na = vlen(A); if (!na) continue; int ta = vtop(A, na), ra = topRun(A, na);
    int triedEmpty = 0;
    for (int b = 0; b < NV; b++) { if (a == b) continue; uint16_t B = s->v[b]; int nb = vlen(B); if (nb == CAP) continue;
      if (nb && vtop(B, nb) != ta) continue;
      if (!nb) { if (ra == na || triedEmpty) continue; triedEmpty = 1; } // empty vials are all alike
      int m = ra < CAP - nb ? ra : CAP - nb;
      St t = *s; uint16_t A2 = A, B2 = B;
      for (int i = 0; i < m; i++) { A2 &= ~(15 << (4 * (na - 1 - i))); B2 |= ta << (4 * (nb + i)); }
      t.v[a] = A2; t.v[b] = B2; canon(&t); out[k++] = t; }
  }
  return k;
}
// ---------- hash table of states ----------
static St *keys; static int32_t *idx; static uint32_t hmask; static int nst;
static uint64_t hsh(const St *s) { uint64_t h = 1469598103934665603ULL; for (int i = 0; i < NV; i++) { h ^= s->v[i]; h *= 1099511628211ULL; } return h; }
static int find(const St *s, int add) {
  uint32_t h = (uint32_t)hsh(s) & hmask;
  while (idx[h] >= 0) { if (!memcmp(&keys[idx[h]], s, sizeof(uint16_t) * NV)) return idx[h]; h = (h + 1) & hmask; }
  if (!add || nst >= LIMIT) return -1;
  keys[nst] = *s; idx[h] = nst; return nst++;
}
static void reset(void) { memset(idx, -1, sizeof(int32_t) * (hmask + 1)); nst = 0; }

// ---------- A* for fewest pours ----------
typedef struct { int f, g, s; } HN;
static HN *heap; static int hn;
static void hpush(HN x) { int i = hn++; heap[i] = x; while (i) { int p = (i - 1) / 2; if (heap[p].f < heap[i].f || (heap[p].f == heap[i].f && heap[p].g >= heap[i].g)) break; HN t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; } }
static HN hpop(void) { HN top = heap[0]; heap[0] = heap[--hn]; int i = 0; for (;;) { int l = 2 * i + 1, r = l + 1, m = i;
  if (l < hn && (heap[l].f < heap[m].f || (heap[l].f == heap[m].f && heap[l].g > heap[m].g))) m = l;
  if (r < hn && (heap[r].f < heap[m].f || (heap[r].f == heap[m].f && heap[r].g > heap[m].g))) m = r;
  if (m == i) break; HN t = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m; } return top; }
static int *gbest;
static int astar(St s0) {
  reset(); hn = 0; canon(&s0); int i0 = find(&s0, 1); gbest[i0] = 0; hpush((HN){ runsLeft(&s0), 0, i0 });
  St out[MAXV * MAXV];
  while (hn) {
    HN x = hpop(); if (x.g > gbest[x.s]) continue;
    St cur = keys[x.s]; if (solved(&cur)) return x.g;
    int k = moves(&cur, out);
    for (int j = 0; j < k; j++) { int before = nst, id = find(&out[j], 1); if (id < 0) return -2; if (nst > before) gbest[id] = 1 << 30;
      if (x.g + 1 < gbest[id]) { gbest[id] = x.g + 1; hpush((HN){ x.g + 1 + runsLeft(&out[j]), x.g + 1, id }); } }
  }
  return -1;
}
// ---------- map everything reachable, then which states can still be solved ----------
static int32_t *eFrom, *eTo, *rStart, *rList, *queue; static int8_t *good; static long ecap;
static void forgiving(St s0, int opt, long *reach, double *dead, int *trapFirst, int *firstAll, double *pathTraps) {
  reset(); canon(&s0); find(&s0, 1); long ne = 0; int over = 0;
  St out[MAXV * MAXV];
  for (int a = 0; a < nst; a++) { St cur = keys[a]; int k = moves(&cur, out);
    for (int j = 0; j < k; j++) { int b = find(&out[j], 1); if (b < 0 || ne >= ecap) { over = 1; break; } eFrom[ne] = a; eTo[ne] = b; ne++; }
    if (over) break; }
  *reach = over ? -nst : nst;
  if (over) { *dead = -1; *trapFirst = -1; *firstAll = -1; *pathTraps = -1; return; }
  int S = nst; memset(rStart, 0, sizeof(int32_t) * (S + 1));
  for (long e = 0; e < ne; e++) rStart[eTo[e] + 1]++;
  for (int i = 0; i < S; i++) rStart[i + 1] += rStart[i];
  int32_t *fill = queue; memcpy(fill, rStart, sizeof(int32_t) * S);
  for (long e = 0; e < ne; e++) rList[fill[eTo[e]]++] = eFrom[e];
  int qh = 0, qt = 0; int *dist = gbest;
  for (int i = 0; i < S; i++) { good[i] = 0; dist[i] = -1; if (solved(&keys[i])) { good[i] = 1; dist[i] = 0; queue[qt++] = i; } }
  while (qh < qt) { int b = queue[qh++]; for (int r = rStart[b]; r < rStart[b + 1]; r++) { int a = rList[r]; if (!good[a]) { good[a] = 1; dist[a] = dist[b] + 1; queue[qt++] = a; } } }
  long bad = 0; for (int i = 0; i < S; i++) bad += !good[i];
  *dead = (double)bad / S;
  // opening pours, and dead-end pours offered along one best route
  int cur = 0, steps = 0; double share = 0; *trapFirst = 0; *firstAll = 0;
  // forward adjacency from eFrom (edges are grouped by source in order)
  long e0 = 0;
  static long *fStart = NULL; static int fcap = 0; if (fcap < S + 1) { free(fStart); fStart = malloc(sizeof(long) * (S + 1)); fcap = S + 1; }
  for (int i = 0; i <= S; i++) fStart[i] = 0;
  for (long e = 0; e < ne; e++) fStart[eFrom[e] + 1]++;
  for (int i = 0; i < S; i++) fStart[i + 1] += fStart[i];
  (void)e0;
  while (!solved(&keys[cur]) && steps < 400) {
    int nxt = -1, tot = 0, trap = 0;
    for (long e = fStart[cur]; e < fStart[cur + 1]; e++) { int b = eTo[e]; tot++; if (!good[b]) trap++; else if (dist[b] == dist[cur] - 1 && nxt < 0) nxt = b; }
    if (steps == 0) { *trapFirst = trap; *firstAll = tot; }
    if (tot) share += (double)trap / tot;
    steps++; if (nxt < 0) break; cur = nxt;
  }
  *pathTraps = steps ? share / steps : 0;
  (void)opt;
}
int main(int argc, char **argv) {
  int doForgive = !(argc > 1 && !strcmp(argv[1], "fast"));
  hmask = (1u << 23) - 1; keys = malloc(sizeof(St) * (LIMIT + 1)); idx = malloc(sizeof(int32_t) * (hmask + 1)); gbest = malloc(sizeof(int) * (LIMIT + 1));
  heap = malloc(sizeof(HN) * (LIMIT * 8L)); ecap = 30L * LIMIT; eFrom = malloc(4 * ecap); eTo = malloc(4 * ecap); rList = malloc(4 * ecap);
  rStart = malloc(4 * (LIMIT + 2)); queue = malloc(4 * (LIMIT + 1)); good = malloc(LIMIT + 1);
  char line[1024];
  while (fgets(line, sizeof line, stdin)) {
    St s; memset(&s, 0, sizeof s); NV = 0; int n = 0; char *p = line;
    for (;; p++) {
      if (*p == '|' || *p == '\n' || *p == 0) { NV++; n = 0; if (*p != '|') break; continue; }
      int c = (*p >= '0' && *p <= '9') ? *p - '0' : *p - 'a' + 10;
      s.v[NV] |= (uint16_t)((c + 1) << (4 * n)); n++;
    }
    for (int i = NV; i < MAXV; i++) s.v[i] = 0;
    int opt = astar(s);
    long reach = 0; double dead = 0, pathT = 0; int tf = 0, fa = 0;
    if (doForgive) forgiving(s, opt, &reach, &dead, &tf, &fa, &pathT);
    printf("%d %ld %.4f %d %d %.4f\n", opt, reach, dead, tf, fa, pathT); fflush(stdout);
  }
  return 0;
}
