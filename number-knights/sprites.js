// Pixel art for Number Knights. Each sprite is 16x16; "." is see-through.
// Letters are looked up in the sprite's palette (k = outline, w = white, e = eye).
const SPRITES = {
  knight: {
    pal: { a: "#c9d3e0", b: "#7d8aa3", c: "#e23b3b", s: "#ffd2a6", d: "#eef2ff", h: "#8a5a2b", y: "#ffd23f" },
    rows: [
      "......ccc.......",
      ".....cccc.......",
      "....kkkkkk......",
      "...kaaaaaak.....",
      "..kawaaaaaak....",
      "..kaakkkkaak..k.",
      "..kaksesekak.kdk",
      "..kaksssskak.kdk",
      "...kaaaaaak..kdk",
      "..kbaaaaaabk.kdk",
      ".kbbacccabbkkyyy",
      ".kbaacycaabkskhk",
      "..kaacccaakkkkk.",
      "...kbbkbbk......",
      "...kbk.kbk......",
      "...kkk.kkk......"
    ]
  },
  wizard: {
    pal: { a: "#7a55e0", b: "#4a2f9e", c: "#ffd23f", s: "#ffd2a6", r: "#7a4a20", g: "#4de1ff", h: "#8a5a2b" },
    rows: [
      ".......kk....kk.",
      "......kak...kggk",
      ".....kaak...kggk",
      "....kacak....kk.",
      "...kaaaaak...kh.",
      "..kkkkkkkkkk.kh.",
      "...krssssrk..kh.",
      "...ksesessk..kh.",
      "...kssssssk..kh.",
      "...kkaaaakk.kskk",
      "..kaacaaaaakk.h.",
      "..kaaacaaaaak.h.",
      "..kaaaacaaaak.h.",
      ".kbaaaaaaaaabkh.",
      ".kbbbbbbbbbbbkh.",
      ".kkkkkkkkkkkkkk."
    ]
  },
  ranger: {
    pal: { a: "#3ba55c", b: "#24733d", c: "#8a5a2b", s: "#ffd2a6", r: "#e0a030", y: "#d9c38a" },
    rows: [
      "......kkkk......",
      ".....kaaaak..kk.",
      "....kaaaaaak.kck",
      "...kaaaaaaaak.kc",
      "...kaarrrraak.kc",
      "...kaksesekak.kc",
      "...kaksssskak.kc",
      "....kaaaaaak..kc",
      "...kbaaaaaabk.kc",
      "..kbbaaaaaabbkkc",
      "..kbacccccabksck",
      "..kbaaaaaaabkkck",
      "...kaaaaaaak..kk",
      "...kbbbkbbbk....",
      "...kcck.kcck....",
      "...kkkk.kkkk...."
    ]
  },
  ninja: {
    pal: { a: "#3a3f5c", b: "#25283b", c: "#ff4d6d", s: "#ffd2a6", d: "#dfe6f2" },
    rows: [
      "......kkkk......",
      ".....kaaaak.....",
      "....kaaaaaak....",
      "...kccccccccck..",
      "...kakssssskak.c",
      "...kakseseskak..",
      "....kaaaaaak....",
      "...kbaaaaaabk...",
      "..kbbaaaaaabbk.k",
      "..kbacccccabkkdk",
      "..kbaaaaaaabskdk",
      "...kaaaaaaakkkk.",
      "...kaaaaaaak....",
      "...kbbbkbbbk....",
      "...kbbk.kbbk....",
      "...kkkk.kkkk...."
    ]
  },

  slime: {
    pal: { a: "#4fd16a", b: "#2e9447" },
    rows: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "......kkkk......",
      "....kkaaaakk....",
      "...kaaaaaawak...",
      "..kaaaaaaaawak..",
      "..kaakkaakkaak..",
      ".kaaakwaakwaaak.",
      ".kaaakkaakkaaak.",
      ".kaaaaaaaaaaaak.",
      ".kbaaaakkaaaabk.",
      "..kbbbbbbbbbbk..",
      "...kkkkkkkkkk..."
    ]
  },
  slimeKing: {
    pal: { a: "#5aa8ff", b: "#2f6fc4", y: "#ffd23f", r: "#ff4d6d" },
    rows: [
      "................",
      "................",
      ".....k.k.k.k....",
      ".....kykykyk....",
      ".....kyyryyk....",
      ".....kkkkkkk....",
      "....kkaaaakk....",
      "...kaaaaaawak...",
      "..kaaaaaaaawak..",
      "..kaakkaakkaak..",
      ".kaaakwaakwaaak.",
      ".kaaakkaakkaaak.",
      ".kaaaaakkaaaaak.",
      ".kbaaaaaaaaaabk.",
      "..kbbbbbbbbbbk..",
      "...kkkkkkkkkk..."
    ]
  },
  bat: {
    pal: { a: "#8a5cd6", b: "#5a3a9e", c: "#ff4d4d" },
    rows: [
      "................",
      "................",
      "................",
      "................",
      ".k.....kk.....k.",
      ".kk...kaak...kk.",
      ".kbk.kaaaak.kbk.",
      "kbbbkaaaaaakbbbk",
      "kbbbkacaacakbbbk",
      "kbbbbaaaaaabbbbk",
      ".kbbkawaawakbbk.",
      "..kk.kaaaak.kk..",
      "......kkkk......",
      "................",
      "................",
      "................"
    ]
  },
  mushroom: {
    pal: { a: "#e23b3b", b: "#a82525", s: "#f5e6c8", c: "#d9c39a" },
    rows: [
      "................",
      "................",
      ".....kkkkkk.....",
      "...kkaawaaakk...",
      "..kaawwaaaawak..",
      ".kaaawaaaaaaaak.",
      ".kaaaaaawwaaaak.",
      "kaawaaaawwaawaak",
      "kbbbbbbbbbbbbbbk",
      ".kkkkkkkkkkkkkk.",
      "....kssssssk....",
      "....ksessesk....",
      "....ksssssck....",
      "....ksskkssk....",
      "....kccccccck...",
      ".....kkkkkkk...."
    ]
  },
  ghost: {
    pal: { a: "#eef3ff", b: "#aab8e0", c: "#ff8fb0" },
    rows: [
      "................",
      "......kkkk......",
      "....kkaaaakk....",
      "...kaaaaaaaak...",
      "..kaaaaaaaaaak..",
      "..kaakeaakeaak..",
      "..kaakeaakeaak..",
      "..kcaaaaaaaacak.",
      "..kaaaakkaaaak..",
      "..kaaaaaaaaaak..",
      "..kaaaaaaaaaak..",
      "..kbaaaaaaaabk..",
      "..kbbaabbaabbk..",
      "..kbkkbkkbkkbk..",
      "..kk..k..k..kk..",
      "................"
    ]
  },
  goblin: {
    pal: { a: "#7cc443", b: "#4f8a26", c: "#8a5a2b", y: "#ffe14d", d: "#5e3a1a" },
    rows: [
      "................",
      "................",
      ".k....kkkk....k.",
      ".kak.kaaaak.kak.",
      "..kakaaaaaakak..",
      "...kaykaaykaak..",
      "...kaaaaaaaaak..",
      "...kaawkkwaaak..",
      "....kaaaaaaak...",
      "...kccckkccck...",
      "..kacccccccak...",
      "..kakcdddcckak..",
      "...kkcccccck....",
      "....kbbkbbk.....",
      "....kbk.kbk.....",
      "....kkk.kkk....."
    ]
  },
  dragon: {
    pal: { a: "#e0503a", b: "#a12e1f", c: "#ffd23f", y: "#ffe14d" },
    rows: [
      "....kk..........",
      "...kaak.........",
      "..kyaaak...kk...",
      ".kaaaaaak.kbbk..",
      "kwkwaaaak.kbbbk.",
      ".kkkkaaakkbbbbk.",
      ".....kaaaabbbbk.",
      "....kaaaaaabbk..",
      "...kaacaaaaak...",
      "...kaccaaaaaak..",
      "...kaccaaaaaaak.",
      "...kaacaaaaaaak.",
      "....kaaaaaaaaakk",
      "....kaak..kaakak",
      "....kkk...kkk.kk",
      "................"
    ]
  },
  water: {
    pal: { a: "#5ec8ff", b: "#2b7fd1", w: "#ffffff" },
    rows: [
      "................",
      ".......kk.......",
      "......kaak......",
      ".....kaaaak.....",
      "....kaaaaaak....",
      "...kaaaaaaaak...",
      "..kaawwaaawwak..",
      "..kaaweaaaweak..",
      ".kaaaaaaaaaaaak.",
      ".kaaaakkkkaaaak.",
      ".kbaaaaaaaaaabk.",
      "kbbaaaaaaaaaabbk",
      "kbwbbaabbaabbwbk",
      ".kkbbkkbbkkbbkk.",
      "...kk..kk..kk...",
      "................"
    ]
  },
  candy: {
    pal: { a: "#ff7ac0", b: "#d6408f", c: "#7dffd0", y: "#ffe14d" },
    rows: [
      "................",
      "......kkkk......",
      "....kkaaaakk....",
      "...kayaacaayk...",
      "..kaaacaaayaak..",
      "..kawwaaaawwak..",
      "..kaweaaaaweak..",
      ".kkaaaakkaaaakk.",
      "kakaaakwwkaaakak",
      "k.kaaaakkaaaak.k",
      "..kbaaaaaaaabk..",
      "..kbbbbbbbbbbk..",
      "...kcccccccck...",
      "...kkkkkkkkkk...",
      "....kk....kk....",
      "................"
    ]
  },
  tentacle: {
    pal: { a: "#b06ae0", b: "#7a3fb0", c: "#ffb3e0" },
    rows: [
      "................",
      ".....kkkkkk.....",
      "....kaaaaaak....",
      "...kaaaaaaaak...",
      "...kawwaawwak...",
      "...kaweaaweak...",
      "...kaaaaaaaak...",
      "....kaakkaak....",
      "...kaaaaaaaak...",
      "..kaaaaaaaaaak..",
      ".kakkakaakakkak.",
      ".kak.kakkak.kak.",
      ".kck.kck.kck.kck",
      "kak.kak..kak.kak",
      "kk..kk....kk..kk",
      "................"
    ]
  },
  badguy: {
    pal: { a: "#3a3550", b: "#25223a", c: "#b01e3c", r: "#ff3040", y: "#ffd23f" },
    rows: [
      "..k..........k..",
      ".kyk........kyk.",
      ".kyyk.kkkk.kyyk.",
      "..kyykaaaakyyk..",
      "...kaaaaaaaak...",
      "...kakkkkkkak...",
      "...kakrkkrkak...",
      "...kaakkkkaak...",
      "..kcaaaaaaaack..",
      ".kccaayyyyaacck.",
      ".kcaaaayyaaaack.",
      "kcckaaaaaaaakcck",
      "kcc.kaaaaaak.cck",
      "kc..kbbkkbbk..ck",
      "k...kbk..kbk...k",
      "....kkk..kkk...."
    ]
  },
  bee: {
    pal: { a: "#ffd23f", d: "#3a2a1a", c: "#cfefff", p: "#ff9ab0" },
    rows: [
      "................",
      "..kkk.kkk...k.k.",
      ".kccckccck..k.k.",
      ".kcwckcwck.k.k..",
      "..kcckcck..kk...",
      "...kkkkkkkkkk...",
      "..kaddaaddaaaak.",
      ".kaaddaaddaweak.",
      ".kaaddaaddaeeak.",
      "kkaaddaaddaaapk.",
      ".kaaddaaddakkak.",
      "..kaddaaddaaak..",
      "...kkkkkkkkkk...",
      "....k.k.k.......",
      "................",
      "................"
    ]
  },
  snail: {
    pal: { a: "#e0963a", b: "#a0621e", s: "#b8e05a", t: "#7fa83a" },
    rows: [
      "................",
      "............k..k",
      "............k..k",
      ".....kkkkk..kk.k",
      "....kaaaaak.ksk.",
      "...kabbbbaak.ksk",
      "...kabaaabak.ksk",
      "...kababbabakssk",
      "...kabaaabbakswk",
      "...kaabbbbak.sek",
      "....kaaaaakssssk",
      ".kkkkkkkkkksssk.",
      "kssssssssssssk..",
      "kttttttttttttk..",
      ".kkkkkkkkkkkk...",
      "................"
    ]
  },
  toad: {
    pal: { a: "#6cc24a", b: "#3f8a2a", c: "#e8f5b0", r: "#ff7a7a" },
    rows: [
      "................",
      "................",
      "...kkk....kkk...",
      "..kwwwk..kwwwk..",
      "..kwekkkkkwekk..",
      ".kaaaaaaaaaaaak.",
      ".kaaaaaaaaaaaak.",
      "kaakkkkkkkkkkaak",
      "kaakrrrrrrrrkaak",
      "kaaakkkkkkkkaaak",
      ".kaccccccccccak.",
      ".kacccccccccak..",
      "kbbkaaaaaaakbbk.",
      "kbbbk.kkk.kbbbk.",
      ".kkk.......kkk..",
      "................"
    ]
  },
  crab: {
    pal: { a: "#ff5a4a", b: "#c23a2a" },
    rows: [
      "................",
      ".kk..........kk.",
      "kaak........kaak",
      "kaa.k......k.aak",
      "kaaak.k..k.kaaak",
      ".kaak.kw.kw.kaak",
      "..kak.ke.ke.kak.",
      "...kkkkkkkkkkk..",
      "..kaaaaaaaaaaak.",
      ".kaaaaakkaaaaaak",
      ".kbaaaaaaaaaaabk",
      "..kbbbbbbbbbbbk.",
      ".k.k.k.....k.k.k",
      "k.k.k.......k.k.",
      "................",
      "................"
    ]
  },
  puffer: {
    pal: { a: "#ffe066", b: "#e0a020", c: "#fff6c8" },
    rows: [
      "................",
      "....k..k..k.....",
      ".k..kkkkkkk..k..",
      "..kkaaaaaaakk...",
      ".kaaaaaaaaaaak..",
      "kkaaaaaaaawwakk.",
      ".kaaaaaaaaweak.k",
      "kkaaaaaaaaaaakkk",
      ".kaaaaaaaakkak.k",
      "kkcccccccccckkk.",
      ".kcccccccccck..k",
      "..kkcccccckk....",
      ".k..kkkkkk..k...",
      "....k..k..k.....",
      "................",
      "................"
    ]
  },
  jelly: {
    pal: { a: "#ff9ad6", b: "#d65ca8", c: "#ffd6f0" },
    rows: [
      "................",
      ".....kkkkkk.....",
      "...kkaaaaaakk...",
      "..kacaaaaaaaak..",
      ".kaccaaaaaaaaak.",
      ".kaawwaaaawwaak.",
      ".kaaweaaaaweaak.",
      ".kaaaaakkaaaaak.",
      "kbbbbbbbbbbbbbbk",
      ".kkkkkkkkkkkkkk.",
      "..kb.kb..kb.kb..",
      "...kb.kb..kb.kb.",
      "..kb.kb..kb.kb..",
      "...kb.kb..kb.kb.",
      "....k..k...k..k.",
      "................"
    ]
  },
  golem: {
    pal: { a: "#9a8f80", b: "#6a6052", c: "#7dffd0" },
    rows: [
      "................",
      ".....kkkkkk.....",
      "....kaaaaaak....",
      "....kacaacak....",
      "....kaaaaaak....",
      "..kkkakkkkakkk..",
      ".kaaakaaaakaaak.",
      "kaabakaaaakabaak",
      "kaaakaaaaaakaaak",
      "kabk.kaaaaak.kbk",
      "kaak.kaabak.kaak",
      ".kk..kaaaaak..kk",
      ".....kaakaak....",
      "....kaak.kaak...",
      "....kkkk.kkkk...",
      "................"
    ]
  },
  beetle: {
    pal: { a: "#5ad1e0", b: "#2f93a8", c: "#c8f8ff", d: "#2a3a4a" },
    rows: [
      "................",
      "................",
      "..........k.k...",
      "...........k.k..",
      "....kkkkkkkddk..",
      "...kaacaaakdwek.",
      "..kacaaaaakddddk",
      "..kcaaacaakddddk",
      ".kaaaaacaaakddk.",
      ".kbaacaaaabk.k..",
      ".kbbaaaaabbk....",
      "..kbbbbbbbk.....",
      ".k.k.k.k.k......",
      "k.k.k.k.k.......",
      "................",
      "................"
    ]
  },
  mole: {
    pal: { a: "#8a6a5a", b: "#5e463a", s: "#ffb3c0", y: "#ffe14d", h: "#ffb02e" },
    rows: [
      "......kyk.......",
      ".....kyyyk......",
      "....khhhhhk.....",
      "...khhhhhhhk....",
      "...kaaaaaaak....",
      "..kaakaaakaak...",
      "..kaaaaaaaaak...",
      "..kaaaksskaak...",
      ".kaaaaakkaaaak..",
      ".ksskaaaaaksskk.",
      ".ksskaaaaakssk..",
      "..kkaaaaaaakk...",
      "...kbaaaaabk....",
      "...kbbkkkbbk....",
      "...kkk...kkk....",
      "................"
    ]
  },
  cupcake: {
    pal: { a: "#ffd6e8", b: "#ff9ac6", c: "#ff3050", d: "#c98a4a" },
    rows: [
      ".......kk.......",
      "......kcck......",
      "......kcck......",
      ".....kkkkkk.....",
      "...kkaaaaaakk...",
      "..kaabaaabaaak..",
      ".kaaaaaaaaaaaak.",
      ".kabwwaaaawwbak.",
      "kaaaweaaaaweaaak",
      "kaaaaaakkaaaaaak",
      "kkkkkkkkkkkkkkkk",
      ".kdkdkdkdkdkdkk.",
      ".kddkddkddkddk..",
      "..kdkdkdkdkdk...",
      "...kkkkkkkkkk...",
      "................"
    ]
  },
  lolli: {
    pal: { a: "#ff6ab0", b: "#ffffff", c: "#7ad6ff", s: "#f0f0f0" },
    rows: [
      ".....kkkkkk.....",
      "...kkabbccakk...",
      "..kbbccaabbcck..",
      ".kccaaaaaaaabbk.",
      ".kaawwaaaawwack.",
      "kbbaweaaaaweaaak",
      "kccaaaaaaaaaabbk",
      "kaabaaakkaaacck.",
      ".kccbaaaaaabbak.",
      ".kaabbccaabbcck.",
      "..kkccaabbcckk..",
      "....kkkkkkkk....",
      ".......ks.......",
      ".......ks.......",
      ".......ks.......",
      ".......kk......."
    ]
  },
  choco: {
    pal: { a: "#8a4a2a", b: "#6a3418", c: "#a8643a", r: "#ff7a7a" },
    rows: [
      "................",
      "...kkkkkkkkkk...",
      "...kcaackcaak...",
      "...kawwakawwk...",
      "...kawekkaewk...",
      "...kkkkkkkkkk...",
      "...kcaackcaak...",
      "...kkwkwkwkwk...",
      "...krrrrrrrrk...",
      "...kkwkwkwkwk...",
      "...kcaackcaak...",
      "..kkaaakkaaakk..",
      ".kbkkkkkkkkkkbk.",
      "..k..kbk.kbk..k.",
      ".....kkk.kkk....",
      "................"
    ]
  },
  skeleton: {
    pal: { a: "#f2f0e6", b: "#b8b4a4" },
    rows: [
      ".....kkkkkk.....",
      "....kaaaaaak....",
      "...kaaaaaaaak...",
      "...kakkaakkak...",
      "...kakkaakkak...",
      "...kaaakkaaak...",
      "....kakakaak....",
      ".....kkkkkk.....",
      "...kkkkaakkkk...",
      "..kaakkbbkkaak..",
      "..kk.kaaaak.kk..",
      ".....kbbbbk.....",
      "......kaak......",
      ".....kak.kak....",
      "....kaak.kaak...",
      "....kkk...kkk..."
    ]
  },
  pumpkin: {
    pal: { a: "#ff9a2e", b: "#c96a10", g: "#3ccf6e", y: "#ffe14d" },
    rows: [
      "................",
      ".......kgk......",
      "......kggk......",
      "...kkkkkkkkkk...",
      "..kaabaabaabak..",
      ".kaabaabaabaabk.",
      "kaakyykaakyykaak",
      "kaakykbaabkykaak",
      "kabaaaabaaaabaak",
      "kabkyyyyyyyykbak",
      "kabakykyykykabak",
      ".kaabkkkkkkbaak.",
      "..kkbaabaabakk..",
      "....kkkkkkkk....",
      "................",
      "................"
    ]
  },
  mummy: {
    pal: { a: "#eae2cc", b: "#b8ae94", r: "#ff5a5a" },
    rows: [
      ".....kkkkkk.....",
      "....kaabbaak....",
      "...kbbaaaabbk...",
      "...kkkkkkkkkk...",
      "...kakrkkrkak...",
      "...kkkkkkkkkk...",
      "...kbbaaabbak...",
      "..kkaabbaaabkk..",
      ".kabkbbaaabkbak.",
      ".kak.kaabbak.kak",
      "..k..kbbaaak..k.",
      ".....kaaabbk....",
      ".....kbbkaak....",
      ".....kaak.kak...",
      "....kbbk..kbbk..",
      "....kkk....kkk.."
    ]
  },
  gargoyle: {
    pal: { a: "#7a8090", b: "#4e5462", r: "#ff3040" },
    rows: [
      ".k............k.",
      "kbk..kk..kk..kbk",
      "kbbk.kakkak.kbbk",
      "kbbbkaaaaaakbbbk",
      "kbbbkakaakakbbbk",
      "kbbkkarkkrakkbbk",
      ".kbkkaaaaaakkbk.",
      "..kkkawkkwakkk..",
      "....kaaaaaak....",
      "...kaaaaaaaak...",
      "..kakaaaaaakak..",
      "..kk.kaaaak.kk..",
      ".....kabbak.....",
      "....kaak.kaak...",
      "...kbbbbkbbbbk..",
      "...kkkkkkkkkkk.."
    ]
  },
  unicorn: {
    pal: { a: "#ffffff", b: "#d8d8f0", y: "#ffd23f", r: "#ff6a8a", o: "#ffb02e", g: "#5adc7a", c: "#5aa8ff", p: "#b06ae0" },
    rows: [
      "...........y....",
      "..........yk....",
      "......rro.yk....",
      ".....rrookkak...",
      "....rgookaaaak..",
      "....ggckaaaeak..",
      "...ggcpkaaaaaak.",
      "...gccpkaaaakkk.",
      "..ccppkaaaak....",
      "..cpp.kaaaak....",
      ".kkkkkaaaaakkk..",
      "kaaaaaaaaaaaaak.",
      "kpkaaaaaaaaaaak.",
      "kp.kaak..kaak...",
      "...kbbk..kbbk...",
      "...kkkk..kkkk..."
    ]
  },
  dino: {
    pal: { a: "#5cc46a", b: "#3a8a46", c: "#d8f0a0", y: "#ffe14d" },
    rows: [
      "................",
      ".........kkkkk..",
      "........kaaaaak.",
      "........kaawaak.",
      "........kaaweaak",
      "........kaaaaaak",
      "........kaakkkkk",
      ".......kaakwkwk.",
      "..k...kaaakkkk..",
      ".kbk.kaaaak.....",
      ".kbkkaccaaakkk..",
      ".kbaaacccaakak..",
      "..kbaaccaaak....",
      "...kbaaaaak.....",
      "....kaak.kak....",
      "....kkkk.kkkk..."
    ]
  },
  snowman: {
    pal: { a: "#f4f8ff", b: "#b8c8e0", c: "#ff9a2e", d: "#2a2a3a", r: "#e23b3b" },
    rows: [
      "................",
      ".....kkkkkk.....",
      ".....kddddk.....",
      "....kkkkkkkk....",
      ".....kaaaak.....",
      "....kaeaaeak....",
      "....kaaacccc....",
      "....kaakkaak....",
      "...krrrrrrrrk...",
      "...kaaaaaarrk...",
      "..kaaaakaaaabk..",
      "..kaaaaaaaaabk..",
      "..kaaaakaaaabk..",
      "..kbaaaaaaabbk..",
      "...kbbbbbbbbk...",
      "....kkkkkkkk...."
    ]
  },
  gingerbread: {
    pal: { a: "#c07a3e", b: "#8a5226", r: "#e23b3b" },
    rows: [
      "................",
      "......kkkk......",
      ".....kaaaak.....",
      "....kaeaaeak....",
      "....kaaaaaak....",
      "....kawwwwak....",
      ".....kaaaak.....",
      "..kkkkaaaakkkk..",
      ".kaaaaaraaaaaak.",
      ".kwaaaaaaaaaawk.",
      "..kkkkaraakkkk..",
      ".....kaaaak.....",
      "....kaaaaaak....",
      "...kaaakkaaak...",
      "...kwwk..kwwk...",
      "...kkk....kkk..."
    ]
  },
  penguin: {
    pal: { a: "#2a2f45", b: "#f4f8ff", c: "#ff9a2e", r: "#e23b3b" },
    rows: [
      "................",
      "......kkkk......",
      ".....kaaaak.....",
      "....kaaaaaak....",
      "....kbebbebk....",
      "....kbbccbbk....",
      "...krrrrrrrrk...",
      "..kaaabbbbaaak..",
      "..kaabbbbbbaak..",
      ".kaaabbbbbbaaak.",
      ".kaaabbbbbbaaak.",
      "..kaabbbbbbaak..",
      "..kaabbbbbbaak..",
      "...kaabbbbaak...",
      "...kcck..kcck...",
      "...kkkk..kkkk..."
    ]
  },
  present: {
    pal: { a: "#e23b3b", b: "#a82030", y: "#ffd23f", m: "#3a0f18" },
    rows: [
      "................",
      ".....yy..yy.....",
      "......yyyy......",
      "..kkkkkyykkkkk..",
      "..kaaaayyaaaak..",
      "..kaeaayyaaeak..",
      "..kkkkkkkkkkkk..",
      "..kwkwkwkwkwkk..",
      "..kmmmmmmmmmmk..",
      "..kkwkwkwkwkwk..",
      "..kaaaayyaaaak..",
      "..kaaaayyaaaak..",
      "..kbaaayyaaabk..",
      "..kbbbbyybbbbk..",
      "..kkkkkkkkkkkk..",
      "................"
    ]
  },
  elf: {
    pal: { g: "#2fa84f", r: "#e23b3b", y: "#ffd23f", s: "#ffd2a6" },
    rows: [
      ".......kyk......",
      "......kggk......",
      "......kgggk.....",
      ".....kggggk.....",
      "....krwrwrwk....",
      "....kssssssk....",
      "..ksksessesksk..",
      "....kssrrssk....",
      ".....kssssk.....",
      "...kggggggggk...",
      "..ksggggggggsk..",
      "...krrryyrrrk...",
      "...kggggggggk...",
      "....kgk..kgk....",
      "...krrk..krrk...",
      "...kkk...kkk...."
    ]
  }
};

// Holiday looks for the heroes (used when Holiday mode is on): letters here are drawn over the hero.
const HOLIDAY_LOOKS = {
  knight: ["......kRRRRRWW..", ".....kRRRRRkWW..", "...WWWWWWWW....."],   // Santa hat
  wizard: [".......WW.......", ".......G........", "......GG........", ".....G.G........", "....GGGGG.......", "..WWWWWWWWWW...."],   // elf-green wizard hat
  ranger: ["..B.B......B.B..", "...BB......BB...", "", "", "", "", "........N......."],   // reindeer antlers and a red nose
  ninja: ["", "", "", "....RWRWRWRWR...", "", "", "", "", "", ".....GGGGG......"]    // candy-cane headband and green belt
};
Object.entries(HOLIDAY_LOOKS).forEach(([id, over]) => {
  const base = SPRITES[id];
  SPRITES[id + "Holiday"] = {
    pal: { ...base.pal, R: "#e23b3b", W: "#ffffff", G: "#2fa84f", B: "#a0663a", N: "#ff3040" },
    rows: base.rows.map((row, y) => [...row].map((ch, x) => over[y] && over[y][x] && over[y][x] !== "." ? over[y][x] : ch).join(""))
  };
});
