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
  }
};
