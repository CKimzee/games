// Creative Kitchen: the recipe web, chapter 1.
// ITEMS: id -> [emoji, name, group]. Base ingredients are free: STORE says whether each lives in the pantry or the fridge.
// TOOLS: where things are made. "hand" means dropping one thing onto another on the counter.
// RECIPES: [tool, [inputs...], output]. Inputs are 1 or 2 items, in any order.
// UNLOCKS: what opens up after so many discoveries.
const KITCHEN = (() => {
  const ITEMS = {
    // pantry
    flour: ["🌾", "Flour", "pantry"], egg: ["🥚", "Egg", "pantry"], sugar: ["🍬", "Sugar", "pantry"], butter: ["🧈", "Butter", "pantry"],
    milk: ["🥛", "Milk", "pantry"], strawberry: ["🍓", "Strawberry", "pantry"], banana: ["🍌", "Banana", "pantry"], chocolate: ["🍫", "Chocolate", "pantry"],
    // mixes (bowl)
    batter: ["🥣", "Batter", "mixes"], pastry: ["🫓", "Pastry Dough", "mixes"], frosting: ["🍥", "Frosting", "mixes"], cream: ["🍶", "Sweet Cream", "mixes"],
    cakeBatter: ["🥄", "Cake Batter", "mixes"], chocBatter: ["🟫", "Chocolate Batter", "mixes"], cookieDough: ["🍘", "Cookie Dough", "mixes"],
    chipDough: ["🍙", "Choc-Chip Dough", "mixes"], fruitSalad: ["🥗", "Fruit Salad", "mixes"], meringueMix: ["☁️", "Fluffy Egg Whites", "mixes"],
    whipped: ["🤍", "Whipped Cream", "mixes"], pinkFrosting: ["🩷", "Pink Frosting", "mixes"], chocFrosting: ["🤎", "Chocolate Frosting", "mixes"],
    // baked (oven)
    sponge: ["🧽", "Sponge Cake", "baked"], brownie: ["🟤", "Brownie", "baked"], cookie: ["🍪", "Sugar Cookie", "baked"], chipCookie: ["🍪", "Chocolate Chip Cookie", "baked"],
    crust: ["🥧", "Pie Crust", "baked"], strawberryPie: ["🍓", "Strawberry Pie", "baked"], bananaBread: ["🍞", "Banana Bread", "baked"],
    meringue: ["☁️", "Meringue", "baked"], muffin: ["🧁", "Muffin", "baked"], chocMuffin: ["🧁", "Chocolate Muffin", "baked"], croissant: ["🥐", "Croissant", "baked"],
    // cooked (pan)
    pancake: ["🥞", "Pancake", "cooked"], friedEgg: ["🍳", "Fried Egg", "cooked"], caramel: ["🍯", "Caramel", "cooked"], hotChoc: ["☕", "Hot Chocolate", "cooked"],
    caramelBanana: ["🍌", "Caramel Banana", "cooked"], crepe: ["🌮", "Crepe", "cooked"],
    // blended (blender)
    bananaSmoothie: ["🥤", "Banana Smoothie", "drinks"], strawberryShake: ["🥤", "Strawberry Milkshake", "drinks"], chocMilk: ["🧋", "Chocolate Milk", "drinks"],
    fruitSmoothie: ["🍹", "Fruit Smoothie", "drinks"], milkshake: ["🥛", "Vanilla Milkshake", "drinks"],
    // frozen (freezer)
    iceCream: ["🍨", "Vanilla Ice Cream", "frozen"], strawberryIce: ["🍧", "Strawberry Ice Cream", "frozen"], chocIce: ["🍦", "Chocolate Ice Cream", "frozen"],
    frozenBanana: ["🧊", "Frozen Banana", "frozen"], fruitPop: ["🍡", "Fruit Pop", "frozen"],
    // put together (hand)
    frostedCake: ["🍰", "Frosted Cake", "treats"], strawberryCake: ["🎂", "Strawberry Party Cake", "treats"], chocCake: ["🎂", "Chocolate Party Cake", "treats"],
    strawberryPancakes: ["🥞", "Strawberry Pancakes", "treats"], bananaPancakes: ["🥞", "Banana Pancakes", "treats"], sundae: ["🍨", "Chocolate Sundae", "treats"],
    iceCreamSandwich: ["🥪", "Ice Cream Sandwich", "treats"], bananaSplit: ["🍌", "Banana Split", "treats"], chocoBananaPop: ["🍫", "Choco-Banana Pop", "treats"],
    milkAndCookies: ["🥛", "Milk and Cookies", "treats"], brownieSundae: ["🍫", "Brownie Sundae", "treats"], cupcake: ["🧁", "Cupcake", "treats"],
    pinkCupcake: ["🧁", "Pink Cupcake", "treats"], pavlova: ["🍓", "Strawberry Cloud", "treats"], crepeStrawberry: ["🌯", "Strawberry Crepe", "treats"],
    caramelSundae: ["🍯", "Caramel Sundae", "treats"], breakfastPlate: ["🍽️", "Big Breakfast", "treats"]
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
    // pan
    ["pan", ["batter", "milk"], "pancake"],
    ["pan", ["egg"], "friedEgg"],
    ["pan", ["sugar"], "caramel"],
    ["pan", ["milk", "chocolate"], "hotChoc"],
    ["pan", ["banana", "caramel"], "caramelBanana"],
    ["pan", ["pancake", "egg"], "crepe"],
    // blender
    ["blender", ["milk", "banana"], "bananaSmoothie"],
    ["blender", ["milk", "strawberry"], "strawberryShake"],
    ["blender", ["milk", "chocolate"], "chocMilk"],
    ["blender", ["fruitSalad", "milk"], "fruitSmoothie"],
    ["blender", ["iceCream", "milk"], "milkshake"],
    // freezer
    ["freezer", ["cream"], "iceCream"],
    ["freezer", ["strawberryShake"], "strawberryIce"],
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
    ["hand", ["friedEgg", "pancake"], "breakfastPlate"]
  ];
  // where each base ingredient is kept (more storage, like a fruit bowl or spice rack, can join later)
  const STORE = { flour: "pantry", sugar: "pantry", chocolate: "pantry", banana: "pantry", egg: "fridge", butter: "fridge", milk: "fridge", strawberry: "fridge" };
  // the kitchen opens up as you discover things: start small so the first choices aren't overwhelming
  const START = { pantry: ["flour", "egg", "sugar", "butter"], tools: ["hand", "bowl", "oven"] };
  const UNLOCKS = [
    { at: 3,  pantry: ["milk"], tools: ["pan"], say: "Milk arrived, and the stove is on!" },
    { at: 7,  pantry: ["strawberry"], tools: ["blender"], say: "Fresh strawberries, and a blender!" },
    { at: 12, pantry: ["chocolate"], tools: ["freezer"], say: "Chocolate, and the freezer is cold!" },
    { at: 18, pantry: ["banana"], say: "Bananas!" }
  ];
  const key = (tool, ins) => tool + ":" + ins.slice().sort().join("+");
  const BY = new Map(RECIPES.map(([t, ins, out]) => [key(t, ins), out]));
  const make = (tool, ins) => BY.get(key(tool, ins)) || null;
  return { ITEMS, TOOLS, RECIPES, STORE, START, UNLOCKS, make, key };
})();
if (typeof module !== "undefined") module.exports = KITCHEN;
