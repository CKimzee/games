// Creative Kitchen: the recipe web, chapter 1.
// ITEMS: id -> [emoji, name, group]. Base ingredients are free: STORE says whether each lives in the pantry or the fridge.
// TOOLS: where things are made. "hand" means dropping one thing onto another on the counter.
// RECIPES: [tool, [inputs...], output]. Inputs are 1 or 2 items, in any order.
// UNLOCKS: what opens up after so many discoveries.
const KITCHEN = (() => {
  const ITEMS = {
    // pantry
    flour: ["🌾", "Flour", "pantry"], egg: ["🥚", "Egg", "pantry"], sugar: ["🍬", "Sugar", "pantry"], butter: ["🧈", "Butter", "pantry"],
    milk: ["🥛", "Milk", "pantry"], ice: ["🧊", "Ice", "pantry"], strawberry: ["🍓", "Strawberry", "pantry"], banana: ["🍌", "Banana", "pantry"], chocolate: ["🍫", "Chocolate", "pantry"],
    // mixes (bowl)
    batter: ["🥣", "Batter", "mixes"], pastry: ["🫓", "Pastry Dough", "mixes"], frosting: ["🍥", "Frosting", "mixes"], cream: ["🍶", "Sweet Cream", "mixes"],
    cakeBatter: ["🥄", "Cake Batter", "mixes"], chocBatter: ["🟫", "Chocolate Batter", "mixes"], cookieDough: ["🍘", "Cookie Dough", "mixes"],
    chipDough: ["🍙", "Choc-Chip Dough", "mixes"], fruitSalad: ["🥗", "Fruit Salad", "mixes"], meringueMix: ["☁️", "Fluffy Egg Whites", "mixes"],
    whipped: ["🤍", "Whipped Cream", "mixes"], crepeBatter: ["🫗", "Crepe Batter", "mixes"], custardMix: ["🟡", "Custard Mix", "mixes"],
    beatenEgg: ["🍋", "Beaten Eggs", "mixes"], crumbleMix: ["🟨", "Crumble Mix", "mixes"], sugaredBerries: ["🍓", "Sugared Strawberries", "mixes"], pinkFrosting: ["🩷", "Pink Frosting", "mixes"], chocFrosting: ["🤎", "Chocolate Frosting", "mixes"],
    // baked (oven)
    sponge: ["🧽", "Sponge Cake", "baked"], brownie: ["🟤", "Brownie", "baked"], cookie: ["🍪", "Sugar Cookie", "baked"], chipCookie: ["🍪", "Chocolate Chip Cookie", "baked"],
    crust: ["🥧", "Pie Crust", "baked"], strawberryPie: ["🍓", "Strawberry Pie", "baked"], bananaBread: ["🍞", "Banana Bread", "baked"],
    meringue: ["☁️", "Meringue", "baked"], muffin: ["🧁", "Muffin", "baked"], chocMuffin: ["🧁", "Chocolate Muffin", "baked"], croissant: ["🥐", "Croissant", "baked"],
    custard: ["🍮", "Custard", "baked"], crumble: ["🥧", "Strawberry Crumble", "baked"],
    // cooked (pan)
    pancake: ["🥞", "Pancake", "cooked"], friedEgg: ["🍳", "Fried Egg", "cooked"], caramel: ["🍯", "Caramel", "cooked"], hotChoc: ["☕", "Hot Chocolate", "cooked"],
    caramelBanana: ["🍌", "Caramel Banana", "cooked"], crepe: ["🌮", "Crepe", "cooked"],
    scrambled: ["🍳", "Scrambled Eggs", "cooked"], jam: ["🫙", "Strawberry Jam", "cooked"],
    // blended (blender)
    bananaSmoothie: ["🥤", "Banana Smoothie", "drinks"], strawberryShake: ["🥤", "Strawberry Milkshake", "drinks"], chocMilk: ["🧋", "Chocolate Milk", "drinks"],
    fruitSmoothie: ["🍹", "Fruit Smoothie", "drinks"], milkshake: ["🥛", "Vanilla Milkshake", "drinks"],
    chocShake: ["🥤", "Chocolate Milkshake", "drinks"], slushie: ["🍧", "Strawberry Slushie", "drinks"], icedChoc: ["🧋", "Iced Chocolate", "drinks"],
    // frozen (freezer)
    iceCream: ["🍨", "Vanilla Ice Cream", "frozen"], strawberryIce: ["🍧", "Strawberry Ice Cream", "frozen"], chocIce: ["🍦", "Chocolate Ice Cream", "frozen"],
    frozenBanana: ["🍌", "Frozen Banana", "frozen"], fruitPop: ["🍡", "Fruit Pop", "frozen"], sorbet: ["🍨", "Strawberry Sorbet", "frozen"],
    // put together (hand)
    frostedCake: ["🍰", "Frosted Cake", "treats"], strawberryCake: ["🎂", "Strawberry Party Cake", "treats"], chocCake: ["🎂", "Chocolate Party Cake", "treats"],
    strawberryPancakes: ["🥞", "Strawberry Pancakes", "treats"], bananaPancakes: ["🥞", "Banana Pancakes", "treats"], sundae: ["🍨", "Chocolate Sundae", "treats"],
    iceCreamSandwich: ["🥪", "Ice Cream Sandwich", "treats"], bananaSplit: ["🍌", "Banana Split", "treats"], chocoBananaPop: ["🍫", "Choco-Banana Pop", "treats"],
    milkAndCookies: ["🥛", "Milk and Cookies", "treats"], brownieSundae: ["🍫", "Brownie Sundae", "treats"], cupcake: ["🧁", "Cupcake", "treats"],
    pinkCupcake: ["🧁", "Pink Cupcake", "treats"], pavlova: ["🍓", "Strawberry Cloud", "treats"], crepeStrawberry: ["🌯", "Strawberry Crepe", "treats"],
    caramelSundae: ["🍯", "Caramel Sundae", "treats"], breakfastPlate: ["🍽️", "Big Breakfast", "treats"],
    shortcake: ["🍰", "Strawberry Shortcake", "treats"], chocCustard: ["🍮", "Chocolate Custard", "baked"], chocCoveredCustard: ["🍫", "Chocolate-Covered Custard", "treats"],
    frostyMilk: ["🥛", "Frosty Milk", "drinks"], bananaSlushie: ["🍌", "Banana Slushie", "drinks"], frappe: ["🧋", "Chocolate Frappe", "drinks"], eggnog: ["🥛", "Eggnog", "drinks"],
    berryBanana: ["🍹", "Berry-Banana Smoothie", "drinks"], cookieShake: ["🥤", "Cookies and Cream Shake", "drinks"],
    strawberrySauce: ["🍓", "Strawberry Syrup", "mixes"], chocShavings: ["🍫", "Chocolate Shavings", "mixes"], cookieCrumbs: ["🍪", "Cookie Crumbs", "mixes"], powderedSugar: ["🌨️", "Powdered Sugar", "mixes"],
    strawberrySundae: ["🍨", "Strawberry Sundae", "treats"], fancyCupcake: ["🧁", "Fancy Cupcake", "treats"], cookiesCream: ["🍨", "Cookies and Cream", "treats"], fancyPancakes: ["🥞", "Snowy Pancakes", "treats"],
    snow: ["❄️", "Snow", "frozen"], snowCone: ["🍧", "Snow Cone", "treats"],
    // silly surprises: things that go a little wrong (or right) when you try something funny
    water: ["💧", "Puddle of Water", "silly"], burnt: ["⚫", "Burnt Crumbs", "silly"], meltedIceCream: ["🫠", "Ice Cream Puddle", "silly"], eggshellShake: ["🤢", "Crunchy Egg Smoothie", "silly"],
    butterSplat: ["💥", "Butter Splatter", "silly"], frozenEgg: ["🥶", "Frozen Fried Egg", "silly"], playDough: ["🟢", "Play Dough", "silly"], bananaMush: ["🍼", "Banana Mush", "silly"],
    iceCreamSoup: ["🥣", "Ice Cream Soup", "silly"], milkIce: ["🧊", "Milk Ice Cube", "silly"], trifle: ["🍨", "Trifle", "treats"], jamTart: ["🥧", "Jam Tart", "treats"]
  };
  const TOOLS = {
    hand:    ["✋", "Put together", "Drop one thing onto another on the counter"],
    bowl:    ["🥣", "Mixing bowl", "Mix raw ingredients"],
    oven:    ["🔥", "Oven", "Bakes mixes and doughs"],
    pan:     ["🍳", "Frying pan", "Cooks on the stove"],
    blender: ["🌀", "Blender", "Whizzes up drinks"],
    freezer: ["❄️", "Freezer", "Makes things cold"]
  };
  const RECIPES = [
    // bowl
    ["bowl", ["flour", "egg"], "batter"],
    ["bowl", ["flour", "butter"], "pastry"],
    ["bowl", ["sugar", "butter"], "frosting"],
    ["bowl", ["milk", "sugar"], "cream"],
    ["bowl", ["batter", "sugar"], "cakeBatter"],
    ["bowl", ["cakeBatter", "chocolate"], "chocBatter"],
    ["bowl", ["pastry", "sugar"], "cookieDough"],
    ["bowl", ["cookieDough", "chocolate"], "chipDough"],
    ["bowl", ["strawberry", "banana"], "fruitSalad"],
    ["bowl", ["egg", "sugar"], "meringueMix"],
    ["bowl", ["cream", "cream"], "whipped"],
    ["bowl", ["frosting", "strawberry"], "pinkFrosting"],
    ["bowl", ["frosting", "chocolate"], "chocFrosting"],
    ["bowl", ["flour", "milk"], "crepeBatter"],
    ["bowl", ["egg", "milk"], "custardMix"],
    ["bowl", ["egg", "egg"], "beatenEgg"],
    ["bowl", ["flour", "sugar"], "crumbleMix"],
    ["bowl", ["strawberry", "sugar"], "sugaredBerries"],
    ["bowl", ["milk", "chocolate"], "chocMilk"],
    ["bowl", ["iceCream", "strawberry"], "strawberryIce"],
    // oven
    ["oven", ["cakeBatter"], "sponge"],
    ["oven", ["chocBatter"], "brownie"],
    ["oven", ["cookieDough"], "cookie"],
    ["oven", ["chipDough"], "chipCookie"],
    ["oven", ["pastry"], "crust"],
    ["oven", ["crust", "strawberry"], "strawberryPie"],
    ["oven", ["batter", "banana"], "bananaBread"],
    ["oven", ["meringueMix"], "meringue"],
    ["oven", ["batter"], "muffin"],
    ["oven", ["muffin", "chocolate"], "chocMuffin"],
    ["oven", ["pastry", "butter"], "croissant"],
    ["oven", ["custardMix"], "custard"],
    ["oven", ["crumbleMix", "strawberry"], "crumble"],
    // pan
    ["pan", ["batter", "milk"], "pancake"],
    ["pan", ["egg"], "friedEgg"],
    ["pan", ["sugar"], "caramel"],
    ["pan", ["milk", "chocolate"], "hotChoc"],
    ["pan", ["banana", "caramel"], "caramelBanana"],
    ["pan", ["crepeBatter"], "crepe"],
    ["pan", ["beatenEgg"], "scrambled"],
    ["pan", ["strawberry", "sugar"], "jam"],
    // blender
    ["blender", ["milk", "banana"], "bananaSmoothie"],
    ["blender", ["iceCream", "strawberry"], "strawberryShake"],
    ["blender", ["iceCream", "chocolate"], "chocShake"],
    ["blender", ["ice", "strawberry"], "slushie"],
    ["blender", ["ice", "hotChoc"], "icedChoc"],
    ["blender", ["fruitSalad", "milk"], "fruitSmoothie"],
    ["blender", ["iceCream", "milk"], "milkshake"],
    // freezer
    ["freezer", ["cream"], "iceCream"],
    ["freezer", ["sugaredBerries"], "sorbet"],
    ["freezer", ["chocMilk"], "chocIce"],
    ["freezer", ["banana"], "frozenBanana"],
    ["freezer", ["fruitSmoothie"], "fruitPop"],
    // put together
    ["hand", ["sponge", "frosting"], "frostedCake"],
    ["hand", ["frostedCake", "strawberry"], "strawberryCake"],
    ["hand", ["sponge", "chocFrosting"], "chocCake"],
    ["hand", ["pancake", "strawberry"], "strawberryPancakes"],
    ["hand", ["pancake", "banana"], "bananaPancakes"],
    ["hand", ["iceCream", "chocolate"], "sundae"],
    ["hand", ["iceCream", "cookie"], "iceCreamSandwich"],
    ["hand", ["iceCream", "banana"], "bananaSplit"],
    ["hand", ["frozenBanana", "chocolate"], "chocoBananaPop"],
    ["hand", ["chipCookie", "milk"], "milkAndCookies"],
    ["hand", ["brownie", "iceCream"], "brownieSundae"],
    ["hand", ["muffin", "frosting"], "cupcake"],
    ["hand", ["muffin", "pinkFrosting"], "pinkCupcake"],
    ["hand", ["meringue", "whipped"], "pavlova"],
    ["hand", ["crepe", "strawberry"], "crepeStrawberry"],
    ["hand", ["iceCream", "caramel"], "caramelSundae"],
    ["hand", ["friedEgg", "pancake"], "breakfastPlate"],
    ["hand", ["sponge", "sugaredBerries"], "shortcake"],
    ["hand", ["sponge", "custard"], "trifle"],
    ["hand", ["crust", "jam"], "jamTart"],
    // chocolate custard two ways
    ["oven", ["custardMix", "chocolate"], "chocCustard"],
    ["hand", ["custard", "chocolate"], "chocCoveredCustard"],
    // the blender takes raw things and made things
    ["blender", ["ice", "milk"], "frostyMilk"],
    ["blender", ["ice", "banana"], "bananaSlushie"],
    ["blender", ["ice", "chocMilk"], "frappe"],
    ["blender", ["milk", "egg"], "eggnog"],
    ["blender", ["banana", "strawberry"], "berryBanana"],
    ["blender", ["iceCream", "cookie"], "cookieShake"],
    ["blender", ["strawberry"], "strawberrySauce"],
    ["blender", ["chocolate"], "chocShavings"],
    ["blender", ["cookie"], "cookieCrumbs"],
    ["blender", ["sugar"], "powderedSugar"],
    ["blender", ["ice"], "snow"],
    ["hand", ["iceCream", "strawberrySauce"], "strawberrySundae"],
    ["hand", ["cupcake", "chocShavings"], "fancyCupcake"],
    ["hand", ["iceCream", "cookieCrumbs"], "cookiesCream"],
    ["hand", ["pancake", "powderedSugar"], "fancyPancakes"],
    ["hand", ["snow", "strawberrySauce"], "snowCone"],
    // silly surprises
    ["oven", ["ice"], "water"],
    ["pan", ["ice"], "water"],
    ["freezer", ["water"], "ice"],
    ["bowl", ["water", "flour"], "playDough"],
    ["oven", ["iceCream"], "meltedIceCream"],
    ["pan", ["iceCream"], "iceCreamSoup"],
    ["freezer", ["meltedIceCream"], "iceCream"],
    ["freezer", ["milk"], "milkIce"],
    ["blender", ["egg"], "eggshellShake"],
    ["blender", ["butter"], "butterSplat"],
    ["freezer", ["friedEgg"], "frozenEgg"],
    ["blender", ["banana"], "bananaMush"]
  ];
  // where each base ingredient is kept (more storage, like a fruit bowl or spice rack, can join later)
  const STORE = { flour: "pantry", sugar: "pantry", chocolate: "pantry", banana: "pantry", egg: "fridge", butter: "fridge", milk: "fridge", strawberry: "fridge", ice: "freezer" };
  // the kitchen opens up as you discover things: start small so the first choices aren't overwhelming
  const START = { pantry: ["flour", "egg", "sugar", "butter"], tools: ["hand", "bowl", "oven"] };
  const UNLOCKS = [
    { at: 3,  pantry: ["milk"], tools: ["pan"], say: "Milk arrived, and the stove is on!" },
    { at: 7,  pantry: ["strawberry"], tools: ["freezer"], say: "Fresh strawberries, and the freezer is cold!" },
    { at: 12, pantry: ["chocolate", "ice"], tools: ["blender"], say: "Chocolate, ice, and a blender!" },
    { at: 18, pantry: ["banana"], say: "Bananas!" }
  ];
  // anything already baked that goes back in the oven alone comes out burnt
  for (const id of Object.keys(ITEMS)) if (ITEMS[id][2] === "baked") RECIPES.push(["oven", [id], "burnt"]);
  const key = (tool, ins) => tool + ":" + ins.slice().sort().join("+");
  // special things to say when something funny happens (by tool and what went in)
  const SAY = {
    "oven:ice": "The ice melted! Now it's just a puddle.",
    "pan:ice": "Sizzle! The ice melted into a puddle.",
    "freezer:water": "The puddle froze back into ice!",
    "bowl:flour+water": "You made play dough! Fun to squish, not to eat.",
    "oven:iceCream": "Oh no, the ice cream melted into a puddle!",
    "pan:iceCream": "Ice cream soup! Warm, drippy and a little silly.",
    "freezer:meltedIceCream": "Frozen again! Good as new.",
    "freezer:milk": "A milk ice cube! Brrr.",
    "blender:egg": "Crunch crunch! Nobody took the shell off first.",
    "blender:butter": "SPLAT! Butter all over the kitchen.",
    "freezer:friedEgg": "A frozen fried egg. Brrr! Not very tasty.",
    "blender:banana": "Banana mush! Perfect for a baby.",
    "blender:ice": "Whirr! The ice turned into fluffy snow."
  };
  const sayFor = (tool, ins, out) => SAY[key(tool, ins)] || (out === "burnt" ? "Oops! It was already baked. Now it's burnt crumbs!" : null);
  const BY = new Map(RECIPES.map(([t, ins, out]) => [key(t, ins), out]));
  const make = (tool, ins) => BY.get(key(tool, ins)) || null;
  const GOALS = [...new Set(RECIPES.map(r => r[2]))].filter(i => ITEMS[i][2] !== "pantry");   // everything there is to discover
  return { ITEMS, TOOLS, RECIPES, STORE, START, UNLOCKS, GOALS, make, key, sayFor };
})();
if (typeof module !== "undefined") module.exports = KITCHEN;
