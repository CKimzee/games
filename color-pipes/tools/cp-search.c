// Color Pipes puzzle search and solver (fast part of the level builder).
//
// Ideas from the puzzle literature (no puzzles copied):
//  - a well-made Numberlink puzzle has exactly one solution and fills every square (Wikipedia; Puzzle Madness keeps
//    solving after the first answer to make sure there is no second one)
//  - no 2-square pipes, a mix of short and long pipes, and a cap on turns per pipe (Puzzle Madness used 6)
//  - solving rules modeled on Matt Zucker's Flow solver: forced moves, dead-end squares, stranded colors and regions,
//    always extending the most constrained color; difficulty = how much guessing it takes, not board size
//
// Build: gcc -O3 -march=native -o /tmp/cp-search color-pipes/tools/cp-search.c
// Modes:
//   cp-search gen n colors seconds seed minGuess maxTurns   -> prints unique puzzles as JSON lines (climbing toward more guessing)
//   cp-search check < puzzles.txt                          -> one puzzle per line "n c1a c1b c2a c2b ..." ; prints stats
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <time.h>

#define MAXN 12
#define MAXC 24
#define NODE_LIMIT 3000000

static int N, NC, NN;
static int nb[MAXN * MAXN][4], nnb[MAXN * MAXN];

typedef struct { int8_t own[MAXN * MAXN]; int16_t head[MAXC], goal[MAXC]; int8_t done[MAXC]; int freeCount; } State;

static long nodes, guesses, guessesToFirst; static int solutions; static State firstSol;

static void setup(int n) {
  N = n; NN = n * n;
  for (int c = 0; c < NN; c++) { int x = c % n, y = c / n, k = 0;
    if (x > 0) nb[c][k++] = c - 1; if (x < n - 1) nb[c][k++] = c + 1; if (y > 0) nb[c][k++] = c - n; if (y < n - 1) nb[c][k++] = c + n; nnb[c] = k; }
}
// Is cell c an open end that a path through free cell could connect to?
static inline int openEnd(const State *s, int c) {
  int o = s->own[c]; if (o < 0) return 1;
  if (s->done[o]) return 0;
  return c == s->head[o] || c == s->goal[o];
}
// Pruning: dead-end free squares, stranded colors, stranded regions. Returns 0 if impossible.
static int viable(const State *s) {
  for (int c = 0; c < NN; c++) if (s->own[c] < 0) {
    int k = 0; for (int j = 0; j < nnb[c]; j++) k += openEnd(s, nb[c][j]);
    if (k < 2) return 0;
  }
  // free regions
  static int comp[MAXN * MAXN]; int nc = 0, q[MAXN * MAXN];
  for (int c = 0; c < NN; c++) comp[c] = -1;
  for (int c = 0; c < NN; c++) if (s->own[c] < 0 && comp[c] < 0) {
    int h = 0, t = 0; q[t++] = c; comp[c] = nc;
    while (h < t) { int u = q[h++]; for (int j = 0; j < nnb[u]; j++) { int v = nb[u][j]; if (s->own[v] < 0 && comp[v] < 0) { comp[v] = nc; q[t++] = v; } } }
    nc++;
  }
  static uint8_t regionOK[MAXN * MAXN];
  memset(regionOK, 0, nc);
  for (int col = 0; col < NC; col++) {
    if (s->done[col]) continue;
    int hd = s->head[col], gl = s->goal[col];
    // head next to goal: fine on its own
    int adjHG = 0; for (int j = 0; j < nnb[hd]; j++) if (nb[hd][j] == gl) adjHG = 1;
    uint64_t hm[3] = {0, 0, 0}; // regions touching the head (up to 192 regions as bits)
    for (int j = 0; j < nnb[hd]; j++) { int v = nb[hd][j]; if (s->own[v] < 0) hm[comp[v] >> 6] |= 1ULL << (comp[v] & 63); }
    int shared = 0;
    for (int j = 0; j < nnb[gl]; j++) { int v = nb[gl][j]; if (s->own[v] < 0 && (hm[comp[v] >> 6] >> (comp[v] & 63) & 1)) { shared = 1; regionOK[comp[v]] = 1; } }
    if (!shared && !adjHG) return 0; // stranded color
  }
  for (int r = 0; r < nc; r++) if (!regionOK[r]) return 0; // a region no unfinished color can fill
  return 1;
}
// options for color col: free neighbors of head (+ completing onto goal)
static int options(const State *s, int col, int *out) {
  int k = 0, hd = s->head[col];
  for (int j = 0; j < nnb[hd]; j++) { int v = nb[hd][j]; if (s->own[v] < 0) out[k++] = v; else if (v == s->goal[col]) out[k++] = -1 - v; }
  return k;
}
static void apply(State *s, int col, int mv) {
  if (mv < 0) { s->done[col] = 1; return; }
  s->own[mv] = (int8_t)col; s->head[col] = (int16_t)mv; s->freeCount--;
}
static int allDone(const State *s) { for (int c = 0; c < NC; c++) if (!s->done[c]) return 0; return 1; }

static int limit = 2;
static void solve(State s, int depth) {
  if (solutions >= limit || nodes > NODE_LIMIT) return;
  nodes++;
  // forced moves, chained
  for (;;) {
    if (!viable(&s)) return;
    if (allDone(&s)) { if (s.freeCount == 0) { if (!solutions) { firstSol = s; guessesToFirst = guesses; } solutions++; } return; }
    int best = -1, bestK = 99, opt[5], bo[5];
    for (int c = 0; c < NC; c++) if (!s.done[c]) { int k = options(&s, c, opt); if (k < bestK) { bestK = k; best = c; memcpy(bo, opt, sizeof opt); if (k <= 1) break; } }
    if (bestK == 0) return;
    if (bestK == 1) { apply(&s, best, bo[0]); continue; }
    // guess: try each option of the most constrained color
    guesses++;
    for (int j = 0; j < bestK; j++) { State t = s; apply(&t, best, bo[j]); solve(t, depth + 1); if (solutions >= limit) return; }
    return;
  }
}
static int initState(State *s, const int *dots) {
  memset(s->own, -1, sizeof s->own); s->freeCount = NN;
  for (int c = 0; c < NC; c++) { int a = dots[2 * c], b = dots[2 * c + 1]; s->own[a] = s->own[b] = (int8_t)c; s->head[c] = (int16_t)a; s->goal[c] = (int16_t)b; s->done[c] = 0; s->freeCount -= 2; }
  return 1;
}
// Solve; returns number of solutions (capped at 2), -1 if search limit hit
static int countSolutions(const int *dots) {
  State s; initState(&s, dots); nodes = guesses = guessesToFirst = 0; solutions = 0;
  solve(s, 0);
  if (nodes > NODE_LIMIT) return -1;
  return solutions;
}

// ---------- making puzzles: a random path through every square, cut into pipes ----------
static uint64_t rs;
static double R(void) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return (rs >> 11) * (1.0 / 9007199254740992.0); }
static int RI(int n) { return (int)(R() * n); }
static int ham[MAXN * MAXN], pos[MAXN * MAXN];
static void serp(void) { int k = 0; for (int y = 0; y < N; y++) for (int i = 0; i < N; i++) ham[k++] = y * N + (y % 2 ? N - 1 - i : i); }
static void reverseRange(int a, int b) { while (a < b) { int t = ham[a]; ham[a] = ham[b]; ham[b] = t; a++; b--; } }
static void backbite(void) {
  if (R() < 0.5) reverseRange(0, NN - 1);
  for (int i = 0; i < NN; i++) pos[ham[i]] = i;
  int end = ham[NN - 1], prev = ham[NN - 2], opts[4], k = 0;
  for (int j = 0; j < nnb[end]; j++) if (nb[end][j] != prev) opts[k++] = nb[end][j];
  int v = opts[RI(k)], i = pos[v];
  reverseRange(i + 1, NN - 1);
}
static int lens[MAXC];
static void randomLens(void) {
  for (int c = 0; c < NC; c++) lens[c] = 3;
  for (int left = NN - 3 * NC; left > 0; left--) lens[RI(NC)]++;
}
static int turnsOf(const int *p, int len) { int t = 0; for (int i = 2; i < len; i++) { int d1 = p[i - 1] - p[i - 2], d2 = p[i] - p[i - 1]; if (d1 != d2) t++; } return t; }
static int adjacent(int a, int b) { for (int j = 0; j < nnb[a]; j++) if (nb[a][j] == b) return 1; return 0; }
// Puzzle from current path + lengths. Returns 0 if it breaks a shape rule.
static int makeDots(int *dots, int maxTurns, int *maxT) {
  int at = 0; *maxT = 0;
  for (int c = 0; c < NC; c++) {
    int *p = &ham[at], L = lens[c];
    if (L < 3) return 0;
    if (adjacent(p[0], p[L - 1])) return 0;          // dots side by side: no puzzle to it
    int t = turnsOf(p, L); if (t > maxTurns) return 0; if (t > *maxT) *maxT = t;
    dots[2 * c] = p[0]; dots[2 * c + 1] = p[L - 1]; at += L;
  }
  return 1;
}
static double now0;
static double elapsed(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec / 1e9 - now0; }

static void printPuzzle(long g, long nd, int maxT) {
  printf("{\"n\":%d,\"paths\":[", N);
  int at = 0;
  for (int c = 0; c < NC; c++) { printf("%s[", c ? "," : ""); for (int i = 0; i < lens[c]; i++) printf("%s%d", i ? "," : "", ham[at + i]); printf("]"); at += lens[c]; }
  printf("],\"guesses\":%ld,\"nodes\":%ld,\"maxTurns\":%d}\n", g, nd, maxT); fflush(stdout);
}

int main(int argc, char **argv) {
  if (argc >= 2 && !strcmp(argv[1], "check")) {
    char line[8192];
    while (fgets(line, sizeof line, stdin)) {
      int dots[2 * MAXC], k = 0, n; char *p = line, *e;
      n = (int)strtol(p, &e, 10); if (e == p) continue; p = e;
      for (;;) { long v = strtol(p, &e, 10); if (e == p) break; dots[k++] = (int)v; p = e; }
      setup(n); NC = k / 2;
      int sols = countSolutions(dots);
      long nd = nodes, g = guesses;
      printf("%d %ld %ld\n", sols, g, nd); fflush(stdout);
    }
    return 0;
  }
  if (argc < 9) { fprintf(stderr, "usage: gen n startColors targetColors seconds seed minGuess maxTurns | check\n"); return 1; }
  int n = atoi(argv[2]), startC = atoi(argv[3]), targetC = atoi(argv[4]); double secs = atof(argv[5]); rs = 0x9E3779B97F4A7C15ULL ^ ((uint64_t)atoll(argv[6]) * 6364136223846793005ULL); for (int i = 0; i < 20; i++) R();
  int minGuess = atoi(argv[7]), maxTurns = atoi(argv[8]);
  setup(n); now0 = 0; now0 = elapsed();
  while (elapsed() < secs) {
    NC = startC;
    serp(); for (int i = 0; i < NN * 30; i++) backbite();
    randomLens();
    int dots[2 * MAXC], mt;
    // climb: small changes to the path and the cut points, keeping unique puzzles with more guessing
    long bestG = -1, bestNodes = 0; int bestHam[MAXN * MAXN], bestLens[MAXC], bestMT = 0;
    for (int step = 0, stuck = 0; stuck < 300 && elapsed() < secs; step++, stuck++) {
      int saveHam[MAXN * MAXN], saveLens[MAXC];
      memcpy(saveHam, ham, sizeof(int) * NN); memcpy(saveLens, lens, sizeof(int) * NC);
      if (step) {
        if (R() < 0.5) { int k = 1 + RI(3); for (int i = 0; i < k; i++) backbite(); }
        else { int a = RI(NC), b = RI(NC); if (a != b && lens[a] > 3) { lens[a]--; lens[b]++; } }
      }
      int ok = makeDots(dots, maxTurns, &mt) && countSolutions(dots) == 1;
      long g = ok ? guesses : -1;
      if (ok && g >= bestG) { if (g > bestG) stuck = 0; bestG = g; bestNodes = nodes; memcpy(bestHam, ham, sizeof(int) * NN); memcpy(bestLens, lens, sizeof(int) * NC); bestMT = mt; }
      else if (step) { memcpy(ham, saveHam, sizeof(int) * NN); memcpy(lens, saveLens, sizeof(int) * NC); }
    }
    if (bestG < 0) continue;
    memcpy(ham, bestHam, sizeof(int) * NN); memcpy(lens, bestLens, sizeof(int) * NC);
    // merge neighboring pipes (Puzzle Madness's "merge links" step) while the puzzle keeps exactly one solution
    while (NC > targetC && elapsed() < secs) {
      int order[MAXC], m = NC - 1, merged = 0;
      for (int i = 0; i < m; i++) order[i] = i;
      for (int i = m - 1; i > 0; i--) { int j = RI(i + 1), t = order[i]; order[i] = order[j]; order[j] = t; }
      for (int oi = 0; oi < m && !merged; oi++) {
        int i = order[oi], saveLens[MAXC], saveNC = NC;
        memcpy(saveLens, lens, sizeof(int) * NC);
        lens[i] += lens[i + 1]; for (int j = i + 1; j < NC - 1; j++) lens[j] = lens[j + 1]; NC--;
        if (makeDots(dots, maxTurns, &mt) && countSolutions(dots) == 1) { merged = 1; bestG = guesses; bestNodes = nodes; bestMT = mt; }
        else { NC = saveNC; memcpy(lens, saveLens, sizeof(int) * NC); }
      }
      if (!merged) break;
    }
    if (NC <= targetC && bestG >= minGuess) printPuzzle(bestG, bestNodes, bestMT);
  }
  return 0;
}
