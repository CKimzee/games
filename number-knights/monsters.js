// The monsters of Number Knights, world by world, with their Monster Book entries.
// Each monster: { sprite, name, blurb, pal? (recolor), float? (hovers in the air) }
// Monster ideas and blurbs by the family; tidied up a little.
const WORLDS = [
  { name: "Meadow", tune: "meadow", monsters: [
      { sprite: "slime", name: "Wobbly Slime", blurb: "So jiggly!" },
      { sprite: "mushroom", name: "Grumpy Mushroom", blurb: "What is he so angry about?" },
      { sprite: "bat", name: "Flappy Bat", blurb: "Flap. Flap. Flap.", float: true },
      { sprite: "bee", name: "Bumble Buzz", blurb: "“Bzzt!”", float: true },
      { sprite: "snail", name: "Sir Slow", blurb: "Legend has it he is super slow." },
      { sprite: "toad", name: "Hoppy Toad", blurb: "He'll put a spring in your step!" },
      { sprite: "ladybug", name: "Dotty Ladybug", blurb: "Seven spots. She counted them herself!" },
      { sprite: "bunny", name: "Bun-Bun", blurb: "Thump thump! Watch out for those teeth." },
      { sprite: "caterpillar", name: "Munchy Caterpillar", blurb: "Eats leaves all day. Then eats more leaves." },
      { sprite: "butterfly", name: "Flutterby", blurb: "So pretty… so sneaky!", float: true },
      { sprite: "hedgehog", name: "Prickles", blurb: "Do not hug. Trust us." },
      { sprite: "trike", name: "Tiny Trike", blurb: "Three horns. Zero manners." }
    ],
    boss: { sprite: "slimeKing", name: "King Slime", blurb: "This slime is HUGE! Also… wears a crown." } },

  { name: "Sunken Sea", tune: "sea", monsters: [
      { sprite: "water", name: "Splashy", blurb: "Drip, drop, SPLASH! Never trust him near a puddle." },
      { sprite: "tentacle", name: "Tickle Tentacles", blurb: "Eight arms means eight times the tickles!" },
      { sprite: "water", name: "Bubble Blob", pal: { a: "#7de8d8", b: "#2fa89a" }, blurb: "Pop! Pop! Pop!" },
      { sprite: "crab", name: "Pinchy", blurb: "Snip snap! Keep your toes away." },
      { sprite: "puffer", name: "Puffer Pop", blurb: "Don't make him nervous… he'll PUFF up!", float: true },
      { sprite: "jelly", name: "Jelly Wiggle", blurb: "Wiggly, jiggly, and a little bit see-through.", float: true },
      { sprite: "fish", name: "Grumpfish", blurb: "Blub. Blub. Hmph.", float: true },
      { sprite: "starfish", name: "Stella Star", blurb: "Five arms for five high-fives!" },
      { sprite: "shark", name: "Fin Chomp", blurb: "Small fins. BIG chomps.", float: true },
      { sprite: "seahorse", name: "Sea Pony", blurb: "Gallops through the waves. Neigh-bubble!", float: true },
      { sprite: "turtle", name: "Shelly", blurb: "Slow and steady wins the… splash!" },
      { sprite: "nessie", name: "Nessie Jr.", blurb: "Long neck. Even longer bedtime stories." }
    ],
    boss: { sprite: "tentacle", name: "Captain Tentacles", pal: { a: "#ff7a5c", b: "#c24a33", c: "#ffe0a0" }, blurb: "Arrr! The captain of the deep, with a tentacle for every job." } },

  { name: "Crystal Cave", tune: "cave", monsters: [
      { sprite: "slime", name: "Bubbly Slime", pal: { a: "#5ad1e0", b: "#2f93a8" }, blurb: "Wobbly Slime's cousin. Even bubblier!" },
      { sprite: "bat", name: "Cave Bat", pal: { a: "#5c6b8a", b: "#39445e" }, blurb: "Hangs upside down. Thinks YOU'RE upside down.", float: true },
      { sprite: "goblin", name: "Goblin Gus", blurb: "Gus loves shiny rocks. Loves them a LOT." },
      { sprite: "golem", name: "Rocky Rumble", blurb: "Rumble, rumble… is that his tummy?" },
      { sprite: "beetle", name: "Gem Beetle", blurb: "Sparkly on top, crunchy underneath." },
      { sprite: "mole", name: "Digger Mole", blurb: "Can't see you. Can dig to you!" },
      { sprite: "dino", name: "Chompy Rex", blurb: "RAWR! Tiny arms, BIG appetite." },
      { sprite: "shardy", name: "Shardy", blurb: "Made of sparkle. Mostly." },
      { sprite: "spider", name: "Webster", blurb: "Spins webs AND tall tales." },
      { sprite: "glowworm", name: "Glowy", blurb: "Brings its own night-light." },
      { sprite: "stego", name: "Stompy Stego", blurb: "Plates on its back, snacks on its mind." },
      { sprite: "troll", name: "Grumble Troll", blurb: "Lives under a rock. Likes it there." }
    ],
    boss: { sprite: "dragon", name: "Pebble Dragon", pal: { a: "#8a96b0", b: "#5c6680", c: "#9ff0ff" }, blurb: "Made of stone. Sneezes gravel. Achoo!" } },

  { name: "Sweet Hills", tune: "sweet", monsters: [
      { sprite: "candy", name: "Gummy Gobbler", blurb: "Gobble gobble! He'll eat anything sweet." },
      { sprite: "candy", name: "Minty Muncher", pal: { a: "#7dffd0", b: "#2fbf8f", c: "#ff7ac0" }, blurb: "Fresh, cool, and a little bit spicy." },
      { sprite: "unicorn", name: "Sprinkle the Unicorn", blurb: "Rainbow mane, glitter hooves, and a BIG sweet tooth." },
      { sprite: "cupcake", name: "Cupcake Crasher", blurb: "Watch out for flying frosting!" },
      { sprite: "lolli", name: "Lolli Twirl", blurb: "Spins so fast she makes herself dizzy." },
      { sprite: "choco", name: "Choco Chomp", blurb: "Chomp chomp! He melts when he gets mad." },
      { sprite: "donut", name: "Donut Dash", blurb: "There's a hole in its plan!" },
      { sprite: "icecream", name: "Brain Freeze", blurb: "Too cool for school. Literally." },
      { sprite: "jellybean", name: "Bean Bounce", blurb: "Boing! Boing! Boing!" },
      { sprite: "marshmallow", name: "Marshy", blurb: "Soft, squishy, and SO grumpy." },
      { sprite: "cookie", name: "Cookie Crumble", blurb: "Crumbs. Crumbs everywhere!" },
      { sprite: "gumdrop", name: "Gumdrop Goon", blurb: "Sugar-coated trouble." }
    ],
    boss: { sprite: "candy", name: "Mega Candy Monster", pal: { a: "#ffd23f", b: "#d69e10", c: "#ff7ac0" }, blurb: "The biggest, sweetest, STICKIEST monster of them all!" } },

  { name: "Spooky Castle", tune: "castle", monsters: [
      { sprite: "ghost", name: "Boo Ghost", blurb: "BOO! …Did it work?", float: true },
      { sprite: "goblin", name: "Sneaky Goblin", pal: { a: "#b07cd6", b: "#7a4fa0" }, blurb: "Shh! He thinks you can't see him." },
      { sprite: "mushroom", name: "Spooky Shroom", pal: { a: "#8a5cd6", b: "#5a3a9e" }, blurb: "Glows in the dark. Ooooh, spooky!" },
      { sprite: "skeleton", name: "Bony Bob", blurb: "Rattle rattle! He's got a funny bone." },
      { sprite: "pumpkin", name: "Pumpkin Grin", blurb: "Always smiling. A little TOO much." },
      { sprite: "mummy", name: "Mummy Wrap", blurb: "All wrapped up. Really needs a bath." },
      { sprite: "cauldron", name: "Bubble Cauldron", blurb: "Double, double, BUBBLE trouble!" },
      { sprite: "candle", name: "Candle Ghoul", blurb: "Lights up the room. Spookily." },
      { sprite: "armor", name: "Clanky Armor", blurb: "Clank. Clank. Nobody's inside!" },
      { sprite: "cat", name: "Shadow Cat", blurb: "Nine lives. All of them spooky." },
      { sprite: "zombie", name: "Zombie Zeke", blurb: "Wants… MATH! Mmm, math." },
      { sprite: "owl", name: "Hoot Owl", blurb: "Whoooo's there?", float: true }
    ],
    boss: { sprite: "dragon", name: "Fire Dragon", blurb: "Hot, hot, HOT! Don't ask him to roast marshmallows." } },

  { name: "Dark Tower", tune: "castle", monsters: [
      { sprite: "tentacle", name: "Shadow Tentacles", pal: { a: "#4a3f6a", b: "#2f2848", c: "#ff3040" }, blurb: "Tickle Tentacles' grumpy twin." },
      { sprite: "candy", name: "Sour Candy", pal: { a: "#8adc3c", b: "#5a9a1c", c: "#ff3040" }, blurb: "One lick and your face goes all scrunchy." },
      { sprite: "water", name: "Murky Splash", pal: { a: "#4a6a7a", b: "#2a404c" }, blurb: "Splashy fell in the mud and never got out." },
      { sprite: "ghost", name: "Grumpy Ghost", pal: { a: "#c0b0e0", b: "#7a6aa0" }, blurb: "Boo Ghost's cranky grandpa.", float: true },
      { sprite: "bat", name: "Shadow Bat", pal: { a: "#2a2838", b: "#16141f", c: "#ff3040" }, blurb: "Red eyes in the dark… and VERY bad breath.", float: true },
      { sprite: "gargoyle", name: "Stone Gargoyle", blurb: "Pretends to be a statue. Totally fooling you." },
      { sprite: "goblin", name: "Gloom Goblin", pal: { a: "#5a6a4a", b: "#3a4a2e", c: "#3a2a3a" }, blurb: "Never smiles. Not even once. Not even a little." },
      { sprite: "badguy", name: "Little Bad Guy", pal: { a: "#5a4a7a", b: "#3a2f58", c: "#e05a7a" }, blurb: "The Bad Guy's sidekick. Very powerful-ish." },
      { sprite: "raptor", name: "Shadow Raptor", blurb: "Fast, clever, and super sneaky." },
      { sprite: "cloud", name: "Storm Cloud", blurb: "Rains on everyone's parade.", float: true },
      { sprite: "crow", name: "Caw Crow", blurb: "CAW! (That means “hi.”)", float: true },
      { sprite: "imp", name: "Fire Imp", blurb: "Tiny, hot, and full of tricks." }
    ],
    boss: { sprite: "badguy", name: "THE BAD GUY", blurb: "He is VERY powerful.", final: true } }
];

// Holiday visitors: when Holiday mode is on, one of these sometimes shows up in place of a regular monster, in any world.
const HOLIDAY = { name: "Holiday Visitors", tune: "holiday", monsters: [
  { sprite: "snowman", name: "Frosty Flurry", blurb: "Brrr! Cool, calm, and a little bit flaky." },
  { sprite: "gingerbread", name: "Ginger Snap", blurb: "Smells delicious. Do NOT try to eat him." },
  { sprite: "penguin", name: "Waddles", blurb: "Slides everywhere on his tummy. Wheeee!" },
  { sprite: "present", name: "Surprise Present", blurb: "Ooh, a present! …Wait, why does it have TEETH?" },
  { sprite: "elf", name: "Tinsel the Elf", blurb: "Wraps up everything. EVERYTHING. Even the cat." },
  { sprite: "slime", name: "Jingle Slime", pal: { a: "#e8394d", b: "#a82030" }, blurb: "Jingle jingle, jiggle jiggle!" }
] };

// !!!SUPER RARES!!! Bigger, shinier, and hard to find. Each one is most likely to show up in its home world,
// but any of them can appear anywhere. (Names and blurbs are placeholders the kids can rename.)
const RARES = [
  { sprite: "rareUnicorn", name: "Rainbow Unicorn", home: "Meadow", blurb: "Its mane has every color… even ones that don't have names yet!" },
  { sprite: "rareButterfly", name: "Prism Butterfly", home: "Meadow", blurb: "When it flaps, rainbows fall like glitter." },
  { sprite: "rareTurtle", name: "Treasure Turtle", home: "Sunken Sea", blurb: "Its shell is a treasure chest. It will NOT share." },
  { sprite: "rareWhale", name: "Pearl Whale", home: "Sunken Sea", blurb: "Wears a giant pearl like a fancy hat.", float: true },
  { sprite: "rareDragon", name: "Diamond Dragon", home: "Crystal Cave", blurb: "Sparkles so bright, you might need sunglasses!" },
  { sprite: "rareGolem", name: "Glimmer Golem", home: "Crystal Cave", blurb: "A walking mountain of gems. Very heavy hugs." },
  { sprite: "rareGummy", name: "Rainbow Gummy Bear", home: "Sweet Hills", blurb: "Six flavors in one bear! Which one is your favorite?" },
  { sprite: "rareCupcake", name: "Cosmic Cupcake", home: "Sweet Hills", blurb: "Baked in outer space. The sprinkles are real stars!" },
  { sprite: "rarePhoenix", name: "Phantom Phoenix", home: "Spooky Castle", blurb: "Bursts into flames, then comes back even shinier!", float: true },
  { sprite: "rareWolf", name: "Moonbeam Wolf", home: "Spooky Castle", blurb: "Only comes out when the moon is just right. AROOO!" },
  { sprite: "rareRex", name: "Thunder Rex", home: "Dark Tower", blurb: "RAWR plus lightning equals… THUNDER RAWR!" },
  { sprite: "rareCat", name: "Cosmo Cat", home: "Dark Tower", blurb: "Has a whole galaxy in its fur. And it still wants a nap." }
];
