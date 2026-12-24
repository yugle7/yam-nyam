// ==========================================================================
// 1. CONSTANTS
// ==========================================================================

const APP_NAME = "yamnyam";

const NUTRIENT_KEYS = [
    "calories",
    "protein",
    "fat",
    "carbs",
    "fiber",
    "sugar",
    "salt",
    "satFat",
    "freeSugar",
    "transFat",
    "water",
    "alcohol",
    "lactose",
    "starch",
    "cholesterol", // mg
    "caffeine", // mg
];

const VITAMIN_KEYS = [
    "vitaminA",
    "vitaminC",
    "vitaminD",
    "vitaminE",
    "vitaminK",
    "vitaminB1",
    "vitaminB2",
    "vitaminB3",
    "vitaminB5",
    "vitaminB6",
    "folate",
    "vitaminB12",
    "omega3",
    "omega6",
    "omega9",
];

const MINERAL_KEYS = [
    "calcium",
    "iron",
    "potassium",
    "magnesium",
    "zinc",
    "phosphorus",
    "copper",
    "manganese",
    "selenium",
    "iodine",
];

const MICRO_KEYS = [...VITAMIN_KEYS, ...MINERAL_KEYS];

// FDA Daily Values; omega-3 and omega-6: adequate intake (NIH); omega-9 has none, so it gets
// the monounsaturated fat norm of MR 2.3.1.0253-21: 10% of 2000 kcal ≈ 22 g
const MICRO_NORMALS = {
    vitaminA: 900,
    vitaminC: 90,
    vitaminD: 20,
    vitaminE: 15,
    vitaminK: 120,
    vitaminB1: 1.2,
    vitaminB2: 1.3,
    vitaminB3: 16,
    vitaminB5: 5,
    vitaminB6: 1.7,
    folate: 400,
    vitaminB12: 2.4,
    omega3: 1.6,
    omega6: 17,
    omega9: 22,
    calcium: 1300,
    iron: 18,
    potassium: 4700,
    magnesium: 420,
    zinc: 11,
    phosphorus: 1250,
    copper: 0.9,
    manganese: 2.3,
    selenium: 55,
    iodine: 150,
};

// Keys of localized unit names (S.g, S.mg, S.mcg)
const MICRO_UNITS = {
    vitaminA: "mcg",
    vitaminC: "mg",
    vitaminD: "mcg",
    vitaminE: "mg",
    vitaminK: "mcg",
    vitaminB1: "mg",
    vitaminB2: "mg",
    vitaminB3: "mg",
    vitaminB5: "mg",
    vitaminB6: "mg",
    folate: "mcg",
    vitaminB12: "mcg",
    omega3: "g",
    omega6: "g",
    omega9: "g",
    calcium: "mg",
    iron: "mg",
    potassium: "mg",
    magnesium: "mg",
    zinc: "mg",
    phosphorus: "mg",
    copper: "mg",
    manganese: "mg",
    selenium: "mcg",
    iodine: "mcg",
};

// TR CU 022/2011 (without aspartame, which is no allergen) and other common food allergens
const ALLERGENS = ["cowsMilk", "eggs", "lactose", "gluten", "treeNuts", "peanuts", "soy", "fish", "crustaceans",
    "molluscs", "sesame", "mustard", "celery", "lupin", "sulfites", "buckwheat", "goatsMilk", "peas", "kiwi",
    "corn", "redMeat", "honey", "rice", "oats", "banana", "avocado", "quinoa", "seeds", "tuna", "chicken",
    "pork", "beef"];

const KCAL_PER_GRAM = {protein: 4, fat: 9, carbs: 4};

const SNACK = 0;
const BREAKFAST = 1;
const LUNCH = 2;
const DINNER = 3;

const DAY = 0;
const WEEK = 1;
const MONTH = 2;

const MAX_GRAMS = 5000;
const DEFAULT_SERVING = 100;

const MEAL_TYPES = [BREAKFAST, LUNCH, DINNER, SNACK];
const PHOTO_MAX_WIDTH = 1280;
const PHOTO_QUALITY = 0.82;

const DEFAULT_PERSON = {
    sex: 1,
    birthdate: 0,
    height: 175,
    weight: 70,
    activity: 1.375,
    manual: [],
    allergens: [],
};

const LOGS = {
    water: {
        max: 10000,
        decimals: 0,
        step: 200,
    },
    sleep: {
        max: 24,
        decimals: 1,
        step: 0.5,
    },
    steps: {
        max: 100000,
        decimals: 0,
        step: 500,
    },
    weight: {
        max: 500,
        decimals: 1,
        step: 0.1,
    },
};

const STORAGE_KEYS = [
    "meals",
    "foods",
    "person",
    "weight",
    "water",
    "sleep",
    "steps",
    "tags",
    "favorites",
    "recents",
];

// ==========================================================================
// 2. EXTERNAL DATA
// ==========================================================================

const translations = window.TRANSLATIONS;
const CLOUD_FOOD_API_URL = {
    ru: "https://functions.yandexcloud.net/d4enp13s8b7ud4jp9hgu",
    en: "https://functions.yandexcloud.net/d4eb0frst5l638a2vqov"
};
// The copy on the server: POST {id, data} saves it for 7 days, GET ?id= gives {data} or 404
const BACKUP_API_URL = "https://functions.yandexcloud.net/<id>";
// Photo recognition: POST {lang, image} (base64 JPEG) gives {text}, the meal in words: «гречка 200 г, котлета»
const RECOGNIZE_API_URL = "https://functions.yandexcloud.net/<id>";

// ==========================================================================
// 3. STATE
// ==========================================================================

let S = {};
let lang = "en";

let person;
let meals = [];
let foods = [];
// Cloud foods found in this session: they enter foods once used (keepFoods)
let cloudFoods = [];
// The phrases of brands, cooking methods and equipment of the language, in the form of normalizePhrase
let phrases = {};
// The words of the brands: they match only the same word, as in the cloud («milka» is no typo of «milk»)
let brandWords = new Set();
let tags = [];

let favorites = [];
let recents = [];

const logs = {
    water: [],
    sleep: [],
    steps: [],
    weight: [],
};

let date = new Date();
let today = new Date(date);

let calendarDate = new Date(date);
let calendarPages = {};
let chosenButton = null;

let page = null;
let link = null;

// ==========================================================================
// 4. UTILS
// ==========================================================================

const $ = (id) => document.getElementById(id);

const pad = (n, d = 2) => String(n).padStart(d, "0");
const getDateKey = (d) => {
    d = new Date(d);
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};
const getKeyDate = (key) =>
    new Date(Math.floor(key / 10000), (Math.floor(key / 100) % 100) - 1, key % 100);
const getTimeText = (d) => {
    d = new Date(d);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
// «22 дек», or with S.monthsGenitive «22 декабря»
const getDateText = (d, months = S.mons) => {
    d = new Date(d);
    return `${d.getDate()} ${months[d.getMonth()]}`;
};

const startOfDay = (d) => {
    d = new Date(d);
    d.setHours(0, 0, 0, 0);
    return d;
};

const addDays = (d, n) => {
    d = new Date(d);
    d.setDate(d.getDate() + n);
    return d;
};

const getMonday = (d) => {
    const x = startOfDay(d);
    const day = x.getDay();
    x.setDate(x.getDate() - (day === 0 ? 6 : day - 1));
    return x;
};

const getWeekday = (d) => (new Date(d).getDay() + 6) % 7;

const round = (x, d = 0) => Math.round(x * 10 ** d) / 10 ** d;

const fmt = (x, d = 0) => (x ? String(round(x, d)).replace(".", ",") : "0");

// Keeps letters, digits, hyphens, percents and decimal points: «молоко 3.2%»
const clean = (s) =>
    String(s)
        .normalize("NFKC")
        .replace(/[^\p{L}\p{M}\p{N}\s%.,-]|[.,](?!\d)|(?<!\d)[.,]/gu, " ")
        .replace(/\s+/gu, " ")
        .trim()
        .slice(0, 100);

const norm = (s) =>
    s.trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const debounce = (fn, ms) => {
    let timer = null;
    let lastArgs = [];
    const call = (...args) => {
        lastArgs = args;
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), ms);
    };
    call.flush = () => {
        if (timer === null) return;
        clearTimeout(timer);
        timer = null;
        fn(...lastArgs);
    };
    return call;
};

const emptyNutrition = () => Object.fromEntries(NUTRIENT_KEYS.map(k => [k, 0]));
const emptyMicro = () => Object.fromEntries(MICRO_KEYS.map(k => [k, 0]));

// ==========================================================================
// 5. CALCULATIONS
// ==========================================================================

const sumItems = (items) => {
    if (!items.length) return null;

    const dst = {
        grams: 0,
        ...emptyNutrition(),
        micro: emptyMicro(),
        healthScore: null,
    };
    // The health score is weighted by calories, by grams when the items have no calories
    const scores = {calories: 0, grams: 0};
    const weights = {calories: 0, grams: 0};

    for (const item of items) {
        const g = item.grams / 100;
        dst.grams += item.grams;

        if (item.nutrition)
            NUTRIENT_KEYS.forEach((k) => (dst[k] += (item.nutrition[k] || 0) * g));

        if (item.micro)
            MICRO_KEYS.forEach((k) => (dst.micro[k] += (item.micro[k] || 0) * g));

        if (item.healthScore != null) {
            const calories = item.nutrition.calories * g;
            weights.calories += calories;
            scores.calories += item.healthScore * calories;
            weights.grams += item.grams;
            scores.grams += item.healthScore * item.grams;
        }
    }

    if (weights.calories) dst.healthScore = scores.calories / weights.calories;
    else if (weights.grams) dst.healthScore = scores.grams / weights.grams;
    return dst;
};

const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));

// Per 100 g. Free sugar is often unknown, so total sugar counts too, five times weaker.
// Alcohol: −40 for an alcoholic drink (from 1 g, stronger than kvass) and up to −40 for strength:
// beer −48, dry wine −61, spirits −80. Foods saved before alcohol was added have none
const computeHealth = (nutrition, micro = {}) => {
    const {calories, protein, fiber, sugar, freeSugar, salt, satFat, alcohol = 0} = nutrition;

    const microCoverage = Object.entries(MICRO_NORMALS).reduce(
        (s, [k, normal]) => s + Math.min((micro[k] || 0) / normal, 1),
        0,
    );

    const s =
        100 -
        30 * clamp(calories / 800) -
        80 * clamp(Math.max(freeSugar / 10, sugar / 50)) -
        35 * clamp(satFat / 10) -
        40 * clamp(salt / 2) -
        (alcohol >= 1 ? 40 : 0) -
        40 * clamp(alcohol / 20) +
        10 * clamp(fiber / 8) +
        10 * clamp(protein / 25) +
        10 * clamp(microCoverage / 5);

    return Math.round(clamp(s, 0, 100));
};

// 0 red → 50 yellow → 100 green, in theme colors
const healthColor = (score) =>
    score < 50
        ? `color-mix(in oklab, var(--red), var(--yellow) ${score * 2}%)`
        : `color-mix(in oklab, var(--yellow), var(--green) ${score * 2 - 100}%)`;

const getAge = (birthdate) => {
    if (!birthdate) return 30;
    const Y = Math.floor(birthdate / 10000);
    const M = Math.floor(birthdate / 100) % 100;
    const D = birthdate % 100;
    const now = new Date();
    const m = now.getMonth() + 1 - M;
    return clamp(now.getFullYear() - Y - (m < 0 || (m === 0 && now.getDate() < D)), 0, 120);
};

const getGoals = ({sex, age, height, weight, activity}) => {
    const calories = Math.max(
        1200,
        (10 * weight + 6.25 * height - 5 * age + (sex ? 5 : -161)) * activity,
    );
    const protein = weight * 1.6;
    const fat = calories / 30;
    const carbs = Math.max(0, (calories - protein * 4 - fat * 9) / 4);
    const salt = 0.92 + 0.0023 * calories;
    return {
        calories,
        protein,
        fat,
        carbs,
        fiber: calories * 0.014,
        sugar: calories / 40,
        salt,
        satFat: calories / 90
    };
};

const getSleep = age =>
    age < 0.33 ? 15.5 :
        age < 1 ? 13.5 :
            age < 3 ? 12.5 :
                age < 6 ? 11.5 :
                    age < 14 ? 10 :
                        age < 18 ? 9 :
                            age < 65 ? 8 :
                                7.5;

const getMistPredictedSteps = (age, sex, weight, height) => {
    const bmi = 10000 * weight / (height * height);
    return Math.round(675.113 + (66.165 * sex) - (5.353 * age) - (6.593 * bmi));
}

const getSteps = (age, sex, weight, height) => {
    const mist = getMistPredictedSteps(age, sex, weight, height);
    const goal = 8000 + 10 * (mist - 360);
    return clamp(goal, 5000, 12000);
};

const getTargets = ({age, sex, weight, height}) => ({
    sleep: getSleep(age),
    steps: getSteps(age, sex, weight, height),
    water: Math.round(weight * 30),
    weight,
});

const updatePerson = () => {
    person.age = getAge(person.birthdate);
    const goals = getGoals(person);
    const targets = getTargets(person);

    person.manual.forEach(key => {
        if (key in goals) goals[key] = person.goals[key];
        else targets[key] = person.targets[key];
    });
    person.targets = targets;
    person.goals = goals;
};

const computeFromIngredients = (ingredients, yieldGrams) => {
    const dst = {
        grams: 0,
        nutrition: emptyNutrition(),
        micro: emptyMicro(),
    };

    for (const {foodId, grams} of ingredients) {
        const f = findFood(foodId);
        if (!f) continue;
        dst.grams += grams;
        NUTRIENT_KEYS.forEach(k => (dst.nutrition[k] += (f.nutrition[k] || 0) * grams));
        MICRO_KEYS.forEach(k => (dst.micro[k] += (f.micro[k] || 0) * grams));
    }

    const g = 1 / (yieldGrams || dst.grams);
    for (const k of NUTRIENT_KEYS) dst.nutrition[k] *= g;
    for (const k of MICRO_KEYS) dst.micro[k] *= g;

    return dst;
};

// ==========================================================================
// 6. PRODUCTS AND SEARCH
// ==========================================================================

// A cloud food comes first: it is chosen again instead of a deleted food with its id
const findFood = (id) => cloudFoods.find((f) => f.id === id) || foods.find((f) => f.id === id);

// Where a catalog record keeps each value of a food; the first path with a value wins
const CATALOG_PATHS = {
    calories: ["nutrients.energy"],
    protein: ["nutrients.protein"],
    fat: ["nutrients.fat"],
    carbs: ["nutrients.carbohydrate"],
    fiber: ["nutrients.fiber"],
    sugar: ["nutrients.sugar"],
    salt: ["minerals.na"], // sodium mg → salt g: / 400
    satFat: ["fatty_acids.saturated"],
    freeSugar: ["nutrients.free_sugar"],
    transFat: ["nutrients.fat_trans"],
    water: ["nutrients.water"],
    alcohol: ["nutrients.alcohol"],
    lactose: ["nutrients.lactose", "sugars.lactose"],
    starch: ["nutrients.starch"],
    cholesterol: ["nutrients.cholesterol"],
    caffeine: ["nutrients.caffeine"],
    vitaminA: ["vitamins.a"],
    vitaminC: ["vitamins.c"],
    vitaminD: ["vitamins.d"],
    vitaminE: ["vitamins.e"],
    vitaminK: ["vitamins.k"],
    vitaminB1: ["vitamins.b1"],
    vitaminB2: ["vitamins.b2"],
    vitaminB3: ["vitamins.b3"],
    vitaminB5: ["vitamins.b5"],
    vitaminB6: ["vitamins.b6"],
    folate: ["vitamins.b9"],
    vitaminB12: ["vitamins.b12"],
    // The catalog keeps omega acids in vitamins or in fatty_acids
    omega3: ["vitamins.omega-3", "fatty_acids.omega-3"],
    omega6: ["vitamins.omega-6", "fatty_acids.omega-6"],
    omega9: ["vitamins.omega-9", "fatty_acids.omega-9"],
    calcium: ["minerals.ca"],
    iron: ["minerals.fe"],
    potassium: ["minerals.k"],
    magnesium: ["minerals.mg"],
    zinc: ["minerals.zn"],
    phosphorus: ["minerals.p"],
    copper: ["minerals.cu"],
    manganese: ["minerals.mn"],
    selenium: ["minerals.se"],
    iodine: ["minerals.i"],
    servingGrams: ["sizes.middle", "sizes.medium", "sizes.plate"],
    pieceGrams: ["sizes.piece"],
    sliceGrams: ["sizes.slice"],
    tspGrams: ["sizes.tsp"],
    tbspGrams: ["sizes.tbsp"],
    cupGrams: ["sizes.cup"], // 240 ml
    // The sizes of the cloud for its units: a plate, else the serving; a pack, else the large size
    plateGrams: ["sizes.plate"],
    packGrams: ["sizes.pack", "sizes.large"],
    handfulGrams: ["sizes.handful"],
};

// Catalog record (starter set or cloud) → Food. Missing values count as 0.
const refFood = (r) => {
    const get = (path) => path.split(".").reduce((o, k) => o?.[k], r);
    const paths = Object.fromEntries(Object.entries(CATALOG_PATHS).map(([k, list]) => [k, list.find(get)]));
    const value = (k) => (paths[k] ? get(paths[k]) : 0);
    const values = (keys) => Object.fromEntries(keys.map((k) => [k, value(k)]));
    const name = capitalize(r.name);
    const nutrition = {...values(NUTRIENT_KEYS), salt: value("salt") / 400};
    const micro = values(MICRO_KEYS);
    return {
        id: r.id,
        kind: r.kind || "product",
        ru: name,
        en: name,
        aliases: r.names || [],
        nutrition,
        micro,
        ingredients: [],
        yieldGrams: null,
        servingGrams: value("servingGrams") || DEFAULT_SERVING,
        pieceGrams: value("pieceGrams") || null,
        sliceGrams: value("sliceGrams") || null,
        tspGrams: value("tspGrams") || null,
        tbspGrams: value("tbspGrams") || null,
        cupGrams: value("cupGrams") || null,
        plateGrams: value("plateGrams") || null,
        packGrams: value("packGrams") || null,
        handfulGrams: value("handfulGrams") || null,
        // Grams in a millilitre: the cup first, the catalog's spoons are uneven (milk: 1.2 by a spoon)
        density: value("cupGrams") / 240 || value("tbspGrams") / 15 || value("tspGrams") / 5 || 1,
        healthScore: computeHealth(nutrition, micro),
        tags: [],
        // Keys of S.allergenNames, S.cookNames, S.equipmentNames and S.brandNames
        allergens: r.allergens || [],
        cooks: r.cooks || [],
        // The catalog sends one equipment key as a string
        equipment: [].concat(r.equipment || []),
        brand: r.brand || "",
        archived: false,
    };
};

const normalizeWord = (w) => {
    w = w.toLowerCase().replace(/ё/g, "е");
    w = wordForms[w] || w;

    if (/[а-я]/.test(w)) {
        for (const e of ruEndings) {
            if (w.length - e.length >= 3 && w.endsWith(e)) return w.slice(0, -e.length);
        }
        return w;
    }
    if (/(o|x|ch|sh|ss)es$/.test(w) && w.length >= 5) return w.slice(0, -2);
    if (/[^aeiou]ies$/.test(w) && w.length >= 6) return w.slice(0, -3) + "y";
    if (w.endsWith("s") && !w.endsWith("ss") && w.length >= 4) return w.slice(0, -1);
    return w;
};

// A fraction is one word, as in the cloud: «кефир 2,5%» → «кефир 2.5», not like «кефир 2%»
const normalizePhrase = s => s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/(\d),(?=\d)/g, "$1.")
    .replace(/[^a-zа-я0-9.\s-]|\.(?!\d)/g, " ")
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean)
    .map(normalizeWord)
    .join(" ");

// The number of letters of both words in the same order: «греч» and «гречк» - 4
const commonLetters = (a, b) => {
    let prev = Array(b.length + 1).fill(0);
    for (const x of a) {
        const cur = [0];
        for (let j = 0; j < b.length; j++) cur.push(x === b[j] ? prev[j] + 1 : Math.max(prev[j + 1], cur[j]));
        prev = cur;
    }
    return prev[b.length];
};

// Similarity of words, as in the cloud (the ratio of rapidfuzz): 1 for the same, from 0.8 for a typo or another ending
// with the same first letter («кофэ» and «коф»), else 0 («суш» and «суп», a word of a brand)
const similarity = (a, b) => {
    const typo = a[0] === b[0] && !brandWords.has(a) && !brandWords.has(b);
    const s = a === b ? 1 : typo ? (2 * commonLetters(a, b)) / (a.length + b.length) : 0;
    return s >= 0.8 ? s : 0;
};

// Foods are scored as the cloud search scores them (search.py of the catalog), only every food, without selecting
// candidates. A query is parsed into its brand, cooking method and equipment (phrases of S.brandPhrases, S.cookPhrases,
// S.equipmentPhrases) and its name, the other words; the confidence of a food is the similarity of the names times the
// factors of the brand, cooking method and equipment, for the best parse. The factors when they differ: the food has
// another one / the food has none / the query has none. The food without the equipment of the query is 0.8: the cloud
// gives 0.95 when the cooking methods of the food are usual for the equipment, the app does not know them
const BRAND_FACTORS = [0.3, 0.5, 0.95];
const COOK_FACTORS = [0.5, 0.7, 0.98];
const EQUIPMENT_FACTORS = [0.8, 0.8, 0.99];
// The food has the same general method (cookPreps): «жаренное на масле» for «жареное»; the query has none, and the
// food is fresh or raw: «помидор» → fresh, not fried
const COOK_PREP = 0.85;
const COOK_PLAIN = 0.99;
// A synonym matches a little worse than the name; a query of a brand only («кока кола») resembles any name this much
const ALTERNATIVE_NAME = 0.96;
const EMPTY_NAME = 0.5;

// The phrases of a table in the words, the words of a phrase in a row: [[first, end, key]]
const findPhrases = (words, table) =>
    words.flatMap((_, i) => words.slice(i).map((__, n) => [i, i + n + 1, table[words.slice(i, i + n + 1).join(" ")]]))
        .filter(([, , key]) => key);

const outside = (words, spans) => words.filter((_, i) => !spans.some(([first, end]) => i >= first && i < end));

// The words of a name without function words and repeats; a negation or a purpose stays with the next word: «кофе без
// сахара» → кофе, без сахар
const nameWords = (words) => {
    const name = [];
    let attached = "";
    for (const w of words) {
        if (S.attachedWords.includes(w)) attached = `${w} `;
        else if (!S.functionWords.includes(w)) {
            name.push(attached + w);
            attached = "";
        }
    }
    return [...new Set(name)];
};

// Parses of a query: each combination of its brand, cooking method and equipment, or none of them, their words apart;
// the other words are the name. «курица гриль» → {name: [куриц], equipment: grill} and {name: [куриц, грил]}
const parseQuery = (text) => {
    const words = normalizePhrase(text).split(" ");
    const [brands, cooks, equipment] = ["brand", "cook", "equipment"].map((k) => [[0, 0, ""], ...findPhrases(words, phrases[k])]);
    return brands.flatMap((b) => cooks.flatMap((c) => equipment.map((e) => [b, c, e])))
        .filter((spans) => spans.every(([first, end], i) => spans.slice(i + 1).every(([f, e]) => end <= f || e <= first)))
        .map(([b, c, e]) => ({name: nameWords(outside(words, [b, c, e])), brand: b[2], cook: c[2], equipment: e[2]}))
        // Function words only are no food: «в» of «кофе 3 в 1»
        .filter((p) => p.name.length || p.brand || p.cook || p.equipment);
};

// The names of a food as words with their weight: all, and without the words of its own brand, cooking methods and
// equipment: «жареная куриная грудка» with fried → [жарен, курин, грудк], [курин, грудк]
const wordsCache = new WeakMap();
const foodWords = (f) => {
    if (!wordsCache.has(f))
        wordsCache.set(f, [[f[lang], 1], ...f.aliases.map((a) => [a, ALTERNATIVE_NAME])].flatMap(([text, weight]) => {
            const words = normalizePhrase(text).split(" ");
            const own = [["brand", [f.brand]], ["cook", f.cooks], ["equipment", f.equipment]]
                .flatMap(([k, keys]) => findPhrases(words, phrases[k]).filter(([, , key]) => keys.includes(key)));
            return [[nameWords(words), weight], [nameWords(outside(words, own)), weight]];
        }));
    return wordsCache.get(f);
};

// F-measure of the words of the query and of a name: a missing word of the query is worse than an extra word of the
// food (recall weighs twice as much)
const nameSimilarity = (query, name) => {
    if (!query.length) return name.length ? EMPTY_NAME : 1;
    if (!name.length) return 0;
    const share = (a, b) => a.reduce((sum, x) => sum + Math.max(...b.map((y) => similarity(x, y))), 0) / a.length;
    const recall = share(query, name);
    const precision = share(name, query);
    return recall && (5 * precision * recall) / (4 * precision + recall);
};

// The factor of a brand or equipment of the query for the ones of the food
const keyFactor = (key, keys, [other, missing, extra]) =>
    key ? (keys.includes(key) ? 1 : keys.length ? other : missing) : keys.length ? extra : 1;

const cookFactor = (cook, cooks) => {
    if (cook && !cooks.includes(cook) && cooks.some((c) => cookPreps[c] === cookPreps[cook])) return COOK_PREP;
    if (!cook && cooks.length && cooks.every((c) => c === "fresh" || c === "raw")) return COOK_PLAIN;
    return keyFactor(cook, cooks, COOK_FACTORS);
};

// The confidence of a food for the parses of a query
const scoreFood = (parses, f) => Math.max(...parses.map((p) => {
    const name = Math.max(...foodWords(f).map(([words, weight]) => weight * nameSimilarity(p.name, words)));
    return name * keyFactor(p.brand, f.brand ? [f.brand] : [], BRAND_FACTORS) * cookFactor(p.cook, f.cooks) *
        keyFactor(p.equipment, f.equipment, EQUIPMENT_FACTORS);
}));

let foodsCounter;

const updateFoodsCounter = () => {
    if (foodsCounter) return;
    foodsCounter = new Map();
    meals.forEach((m) =>
        m.items.forEach(({foodId}) => {
            if (foodId != null)
                foodsCounter.set(foodId, (foodsCounter.get(foodId) || 0) + 1);
        }),
    );
};

const userFoods = () => foods.filter((f) => !f.archived);
const getActiveFoods = () => [...userFoods(), ...cloudFoods];

// Candidate comparison: confidence, food of the user before a cloud one, favorites, frequency, shorter name
const compareFoodMatches = (a, b) => {
    updateFoodsCounter();
    return (
        b.confidence - a.confidence ||
        cloudFoods.includes(a.food) - cloudFoods.includes(b.food) ||
        favorites.includes(b.food.id) - favorites.includes(a.food.id) ||
        (foodsCounter.get(b.food.id) || 0) - (foodsCounter.get(a.food.id) || 0) ||
        a.food[lang].length - b.food[lang].length
    );
};

const rankFoods = (query, activeFoods = getActiveFoods()) => {
    if (!normalizePhrase(query)) return [];
    const parses = parseQuery(query);
    return activeFoods
        .map((food) => ({food, confidence: scoreFood(parses, food)}))
        .filter((m) => m.confidence >= 0.5)
        .sort(compareFoodMatches);
};

const matchFood = (text, activeFoods) => rankFoods(text, activeFoods)[0];

// A match taken as the food itself. Below it, the food may be another one with almost the same
// words ("хлеб" → "банановый хлеб", 0.83), so the cloud is asked
const CONFIDENT_MATCH = 0.9;
// The edge of the foods of the user over the cloud: one is taken from 0.85, and a cloud answer must be
// surer than the best of them by more than this
const USER_EDGE = 0.05;

// A cloud answer is taken from this confidence, the bar of the cloud itself: a weak one is another food
const CLOUD_MATCH = 0.8;
// A weak match is taken from this confidence when the cloud has no food for it or there is no network; below it the
// food stays unknown rather than another one («куриный бульон» → куриное яйцо, 0.5)
const WEAK_MATCH = 0.6;
// A piece joined by «и», «с» is one food from this confidence of the app or of the cloud: a name without other words
// («хлеб с маслом» → бутерброд с маслом, 0.96; «вареники с картошкой» of Ашан, 0.95 of the app) or a typo the cloud
// knows («чаек с лимоном» → чай с лимоном, 0.98 of the cloud); not «гречка и котлета» → котлеты из гречки с авокадо
// (0.91 of the app, 0.9 of the cloud)
const JOINED_MATCH = 0.95;

const isConfident = (match) =>
    !!match && match.confidence >= CONFIDENT_MATCH - (cloudFoods.includes(match.food) ? 0 : USER_EDGE);

// The cloud function finds one food in a piece of text with its quantity ("пол литра молока"): a catalog
// record with the confidence of the match and the amount it read. The answer is {food, grams}: grams
// only for a quantity the app does not read ("тарелка супа"); null when nothing is found. A piece joined by «и», «с»
// (joined) may be several foods
const fetchCloudFood = async (text, joined) => {
    const query = clean(text).toLowerCase();
    // The name without the quantity the app reads
    const parsed = parseQuantity(norm(text));
    const name = clean(parsed.name).toLowerCase();
    try {
        const res = await fetch(`${CLOUD_FOOD_API_URL[lang]}?query=${encodeURIComponent(query)}`);
        const r = res.ok ? await res.json() : null;
        if (!r) return null;
        // The words of the query with the number the app read go in a row in the name of the answer, each may
        // differ by a letter, without the quantity the cloud read: the number is part of the name. «ессентуки 17»,
        // «7up», «каша 5 злаков» → «многозерновая кашка 5 злаков» are one serving, not 17, 7 or 5, «хлеб 8 злаков
        // 2 куска» → «хлеб 8 злаков» two pieces; «сыр 4» → «киш 4 сыра» is not
        const words = r.name.split(" ");
        const inName = (text) => !parseQuantity(text).guessed &&
            words.some((_, i) => text.split(" ").every((w, j) => similarity(words[i + j] || "", w) >= 0.8));
        const whole = r.amount ? withoutAmounts(query).some(([rest]) => inName(rest)) : inName(query);
        // Only the cloud read the quantity, or the app took a number of the name for it: the grams of the cloud
        // are taken, and the name with its words is no synonym
        const grams = r.amount && (parsed.guessed || whole) ? r.amount.grams : null;
        // The confidence of the cloud is on the scale of the app (scoreFood), and the cloud also knows typos and
        // colloquial words («картоха» → картошка). The app takes its own only when it took a number for the
        // quantity that the cloud did not: «сыр 4» → «киш 4 сыра» is a weak match of «сыр»
        const parses = parseQuery(name);
        const own = scoreFood(parses, refFood(r));
        const confidence = r.amount || parsed.guessed || whole ? r.confidence : own;
        // An answer of the brand of the query is taken from EMPTY_NAME: a query of a brand only («ред булл») gets no
        // more from the cloud
        const bar = parses.some((p) => p.brand && p.brand === r.brand) ? EMPTY_NAME : CLOUD_MATCH;
        // A food of the user almost as good wins; the number is part of the name, so it is compared with the query
        const user = matchFood(whole ? query : name, userFoods())?.confidence || 0;
        if (confidence < bar || confidence <= user + USER_EDGE || (joined && Math.max(own, r.confidence) < JOINED_MATCH))
            return null;
        // The name is a synonym, so it finds the food locally from now on
        const food = refFood({...r, names: [...(r.names || []), ...(grams || whole ? [] : [name])]});
        return {food, grams: grams || (whole ? toGrams(1, "pc", food) : null), whole};
    } catch {
        return null;
    }
};

// Adds a cloud food to the search unless it is there; true when added. A food of the user like it is no reason:
// fetchCloudFood gives a food only surer than the foods of the user
const mergeCloudFood = (food) => {
    if (getActiveFoods().some((f) => f.id === food.id)) return false;
    cloudFoods.push(food);
    return true;
};

// Puts the food into foods in place of the one with its id: an edited or a deleted food
const putFood = (food) => {
    cloudFoods = cloudFoods.filter((f) => f.id !== food.id);
    const i = foods.findIndex((f) => f.id === food.id);
    if (i < 0) foods.push(food);
    else foods[i] = food;
};

// A cloud food is kept once used in a saved meal, a favorite or a recipe: they refer to it by id
const keepFoods = (ids) => {
    const used = cloudFoods.filter((f) => ids.includes(f.id));
    used.forEach(putFood);
    if (used.length) saveFoods();
};

// Starter foods come with the app; without network they are fetched again on the next launch
const loadStarterFoods = async () => {
    if (read("starterFoods", false)) return;
    try {
        const text = await (await fetch(`foods/${lang}.jsonl`)).text();
        text.split("\n").filter(Boolean).map((line) => refFood(JSON.parse(line)))
            .forEach((f) => foods.some((x) => x.id === f.id) || foods.push(f));
        if (saveFoods()) write("starterFoods", true);
    } catch {
        // Offline
    }
};

// ==========================================================================
// 7. PARSER
// ==========================================================================

const unitOf = (word) => {
    const w = word.toLowerCase().replace(/ё/g, "е").replace(/\.$/, "");
    if (/^(г|гр|грамм|грамма|граммов|g|gr|gram|grams)$/.test(w)) return "g";
    if (/^(кг|kg|кило|килограмм|килограмма|килограммов)$/.test(w)) return "kg";
    if (/^(мл|ml|миллилитр|миллилитра|миллилитров)$/.test(w)) return "ml";
    if (/^(л|l|литр|литра|литров|liter|liters|litre|litres)$/.test(w)) return "l";
    // Weights only with a number, as grams: «pound cake» is a cake
    if (/^(oz|ounce|ounces)$/.test(w)) return "oz";
    if (/^(lb|lbs|pound|pounds)$/.test(w)) return "lb";
    if (/^(шт|штук|штука|штуки|штучки|pc|pcs|piece|pieces)$/.test(w)) return "pc";
    if (/^(кусок|куска|кусков|куски|кусочек|кусочка|кусочков|кусочки|ломтик|ломтика|ломтиков|ломтики|доль(ка|ки|ку|ек)|slices?|wedges?)$/.test(w))
        return "slice";
    if (/^(чл|tsp|teaspoon|teaspoons)$/.test(w)) return "tsp";
    if (/^(стл|tbsp|tablespoon|tablespoons)$/.test(w) || /^лож/.test(w)) return "tbsp";
    if (/^(стакан|стакана|стаканов|стаканчик|кружка|чашка|бокал|бокала|бокалов|фужер|cups?|glass|glasses|mugs?)$/.test(w))
        return "cup";
    if (/^(порция|порции|порций|порцию|serving|servings)$/.test(w)) return "serving";
    // Containers, as in the units of the cloud: «тарелка борща», «бутылка пива», «горсть миндаля», «a can of beans»
    if (/^(тарел(ка|ки|ку|ок|очка)|мис(ка|ки|ку|ок|очка)|plates?|bowls?)$/.test(w)) return "plate";
    if (/^(пач(ка|ки|ку|ек)|упаков(ка|ки|ку|ок)|бан(ка|ки|ку|ок|очка)|бутыл(ка|ки|ку|ок|очка)|(pack|packet|package|can|tin|bottle|jar|bag|carton)s?|box(es)?)$/.test(w))
        return "pack";
    if (/^(горст(ь|и|ей|очка)|handfuls?)$/.test(w)) return "handful";
    return null;
};

// Units that can be written without a number: "a glass of milk"
const COUNTABLE_UNITS = ["pc", "slice", "tsp", "tbsp", "cup", "serving", "plate", "pack", "handful"];

// Spoons and a cup weigh what the food says, else their millilitres (cup: 240 ml) × density; a container without
// its size is a serving
const toGrams = (count, unit, food) => {
    const serving = food?.servingGrams || DEFAULT_SERVING;
    const density = food?.density || 1;
    const k =
        {
            g: 1,
            kg: 1000,
            ml: density,
            l: 1000 * density,
            oz: 28.35,
            lb: 453.6,
            pc: food?.pieceGrams || serving,
            // A chunk is a slice, not a piece: «хлеб 2 куска» are 2 slices, not 2 servings of bread
            slice: food?.sliceGrams || food?.pieceGrams || serving,
            tsp: food?.tspGrams || 5 * density,
            tbsp: food?.tbspGrams || 15 * density,
            cup: food?.cupGrams || 240 * density,
            serving,
            plate: food?.plateGrams,
            pack: food?.packGrams,
            handful: food?.handfulGrams,
        }[unit] || serving;
    return Math.max(1, Math.round(count * k));
};

// Number words and spoons in the form parseQuantity reads: «полтора стакана» → «1.5 стакана», «двести
// пятьдесят» → «250», «полкило» → «0.5 кило», «чайная ложка» → «чл»; «на пару» is steamed, not two.
// The English fillers go: «half a banana», «a couple of eggs»; a percent sticks to its number: «молоко 3,2 %»
const normalizeAmounts = (text) => {
    const words = [];
    text
        .replace(/\s*(?:процент[а-я]*|percents?)(?![a-zа-я])/gi, "%")
        .replace(/\s+%/g, "%")
        .replace(/(^|\s)ч\.\s?л\.?/gi, "$1 чл ")
        .replace(/(^|\s)ст\.\s?л\.?/gi, "$1 стл ")
        .replace(/чайн\S*\s+лож\S*/gi, " чл ")
        .replace(/столов\S*\s+лож\S*/gi, " стл ")
        .replace(/(^|\s)(?:a|an|of)(?=\s|$)/gi, " ")
        .trim()
        .split(/\s+/)
        .forEach((word) => {
            const half = word.match(/^пол-?(\S+)/);
            const n = words.at(-1) === "на" ? undefined : numberWords[word];
            if (half && unitOf(half[1])) words.push(0.5, half[1]);
            else if (n === undefined) words.push(word);
            else if (typeof words.at(-1) === "number") words.push(words.pop() + n);
            else words.push(n);
        });
    return words.join(" ");
};

// A number with or without its unit: «200», «0,5», «200г»
const isAmount = (word) => {
    const m = word.match(/^\d+(?:[.,]\d+)?([a-zа-я]*)\.?$/);
    return !!m && (!m[1] || !!unitOf(m[1]));
};

const CONNECTORS = ["и", "с", "со", "and", "with", "+"];

// The end of the quantity at i: its number and the units after it
const amountEnd = (words, i) => {
    let end = i + 1;
    while (end < words.length && unitOf(words[end])) end++;
    return end;
};

// The text without one of its quantities, and that quantity: «хлеб 8 злаков 2 куска» → [«хлеб злаков 2 куска»,
// «8»], [«хлеб 8 злаков», «2 куска»]
const withoutAmounts = (text) => {
    const words = text.split(" ");
    return words.flatMap((w, i) => {
        if (!isAmount(w)) return [];
        const end = amountEnd(words, i);
        return [[[...words.slice(0, i), ...words.slice(end)].join(" "), words.slice(i, end).join(" ")]];
    });
};

// A quantity starts or ends a food without a comma: «5 яблок 2 яйца», «яйцо 1 шт молоко 200 мл». When the
// text ends with a quantity, quantities follow their foods; otherwise a quantity begins the next food,
// unless another quantity, «и» or the end follows it: «гречка 200 г 2 яйца», «гречка 200 г и котлета»
const splitByAmounts = (part) => {
    const words = part.split(" ");
    const isName = (w) => !isAmount(w) && !unitOf(w) && !CONNECTORS.includes(w);
    const tail = words.filter((w) => !unitOf(w)).at(-1);
    const suffix = !!tail && isAmount(tail);
    const pieces = [];
    let piece = [];
    for (let i = 0; i < words.length;) {
        if (!isAmount(words[i]) || !piece.some(isName)) {
            piece.push(words[i++]);
            continue;
        }
        const end = amountEnd(words, i);
        const next = words[end];
        if (suffix || !next || isAmount(next) || CONNECTORS.includes(next)) {
            pieces.push([...piece, ...words.slice(i, end)]);
            piece = [];
        } else {
            pieces.push(piece);
            piece = words.slice(i, end);
        }
        i = end;
    }
    pieces.push(piece);
    // «5 яблок и | 2 яйца»: the connector between them goes
    return pieces.map((p) => p.filter((w, i) => !CONNECTORS.includes(w) || (i > 0 && i < p.length - 1)).join(" "));
};

// The names of a food in the form of a parsed text: «пицца четыре сыра» → «пицца 4 сыра»
const namesCache = new WeakMap();
const parsedNames = (f) => {
    if (!namesCache.has(f))
        namesCache.set(f, [f.ru, f.en, ...f.aliases].filter(Boolean).map((n) => clean(normalizeAmounts(norm(n)))));
    return namesCache.get(f);
};

// A food named with a number or a unit, so they are no quantity: «хлеб 8 злаков», «пицца четыре сыра», «7up»,
// «glass noodles». Only a text with a digit or a unit is looked up, and only by the exact name
const namedFood = (text) => {
    const key = clean(text);
    return /\d/.test(key) || key.split(" ").some(unitOf)
        ? getActiveFoods().find((f) => parsedNames(f).includes(key))
        : null;
};

// The food named with a number and the quantity before or after the name: «хлеб 8 злаков» → no quantity,
// «хлеб 8 злаков 2 куска» → «2 куска», «2 slices 5 grain bread» → «2 slices»
const findNamed = (text) => {
    const food = namedFood(text);
    if (food) return {food, quantity: ""};
    for (const [rest, quantity] of withoutAmounts(clean(text))) {
        const food = namedFood(rest);
        if (food) return {food, quantity};
    }
    return null;
};

// Parts of the text: by semicolons, new lines, commas not between digits and the end of a sentence («Гречка
// 150 г. Кофе»: a period before a capital letter, but not after an abbreviation: «Dr. Pepper»)
const splitParts = (text) =>
    text
        .split(/[;\n]|(?<!\d),|,(?!\d)|(?<!(?:^|\s)\p{Lu}\p{Ll}?)\.\s+(?=\p{Lu})/u)
        .map((part) => normalizeAmounts(norm(part)))
        .filter(Boolean)
        // A part of a cooking method or equipment only belongs to the food before it: «chicken breast, grilled»
        .reduce((parts, part) => (parts.length && parseQuery(part).some((p) => !p.name.length && !p.brand)
            ? [...parts.slice(0, -1), `${parts.at(-1)} ${part}`] : [...parts, part]), []);

// Pieces of the text: parts split by quantities, unless a part is a food whole: locally or by the answer of
// the cloud, whose name has its number («пицца 4 сыра», «хлеб 8 злаков 2 куска»)
const splitPieces = (text) =>
    splitParts(text)
        .flatMap((part) => (findNamed(part) || cloudAnswers.get(part)?.whole ? [part] : splitByAmounts(part)))
        .filter(Boolean);

// «и», «с» split a piece unless it is a food whole: locally or by the answer of the cloud («хлеб с маслом»)
const splitJoined = (piece) =>
    findNamed(piece) || isConfident(matchFood(clean(parseQuantity(piece).name))) || cloudAnswers.get(piece)
        ? [piece]
        : piece.split(/\s+(?:и|с|со|and|with)\s+|\s*\+\s*/i).map(norm).filter(Boolean);

const splitFragments = (text) => splitPieces(text).flatMap(splitJoined);

const parseQuantity = (fragment) => {
    let text = normalizeAmounts(fragment);

    // A whole number not followed by % and not glued to a word: «молоко 3.2%» is a kind of milk, not 3.2 pieces;
    // «кофе x2» is a name, perhaps of a food the user will create
    const number = text.match(/(?<![a-zа-я\d.,])(\d+(?:[.,]\d+)?)(?![.,]?\d|\s*%)\s*([a-zа-я]+\.?)?/i);
    if (number) {
        const count = +number[1].replace(",", ".") || 1;
        let unit = number[2] ? unitOf(number[2]) : null;
        const consumed = unit ? number[0] : number[1];
        // Cut out the number by match position, not the first occurrence in the string
        const name =
            text.slice(0, number.index) +
            " " +
            text.slice(number.index + consumed.length);

        if (!unit) unit = count <= 20 ? "pc" : "g";
        return {count, unit, name};
    }

    const words = text.split(/\s+/);
    const i = words.findIndex((w) => COUNTABLE_UNITS.includes(unitOf(w)));
    if (i >= 0) {
        const unit = unitOf(words[i]);
        words.splice(i, 1);
        return {count: 1, unit, name: words.join(" ")};
    }
    // No quantity: one piece is a guess
    return {count: 1, unit: "pc", name: text, guessed: true};
};

// Unresolved items have no food
const itemAllergens = (item) => findFood(item.foodId)?.allergens || [];

// The allergens of a food marked in the profile: its name is red, the portion sheet lists them
const userAllergens = (food) => (food?.allergens || []).filter((a) => person.allergens.includes(a));

// Name with the brand: «Латте - KFC»; a brand missing from the dictionary is not shown
const foodName = (food) => food[lang] + (S.brandNames[food.brand] ? ` - ${S.brandNames[food.brand]}` : "");

// Cooking methods and equipment for choosing a food: «жареное, сковорода»; unknown keys are skipped.
// The names come from data.js, so they are not cleaned (clean() drops commas)
const foodDetails = (food) =>
    [...food.cooks.map((k) => S.cookNames[k]), ...food.equipment.map((k) => S.equipmentNames[k])]
        .filter(Boolean)
        .join(", ");

const makeItem = (food, grams) => ({
    foodId: food.id,
    name: food[lang],
    grams,
    nutrition: {...food.nutrition},
    micro: {...food.micro},
    healthScore: food.healthScore,
});

// Items keep the fragment they came from, so parsing again keeps the items the user changed
const parseMeal = (text) =>
    splitFragments(text).map((fragment) => {
        // A food named with its numbers is found by its own name, with the quantity besides them: «хлеб 8 злаков»
        // is one serving, «хлеб 8 злаков 2 куска» two pieces
        const named = findNamed(fragment);
        const {count, unit, name} = named
            ? {...parseQuantity(named.quantity), name: named.food[lang]}
            : parseQuantity(fragment);
        const query = clean(name);
        const match = matchFood(query);
        // A weak match waits for the cloud, which may know the food (loadCloudItems); without its food
        // (null) the weak match is taken from WEAK_MATCH
        const answer = cloudAnswers.get(fragment);
        const weak = answer === null && match?.confidence >= WEAK_MATCH;
        const food = answer ? answer.food : isConfident(match) || weak ? match.food : null;
        // The grams of the cloud for a quantity the app does not read: «a spoonful of honey»
        const grams = answer?.grams || toGrams(count, unit, food);
        const item = food
            ? makeItem(food, grams)
            : {
                foodId: null,
                name: capitalize(query || clean(fragment)),
                grams,
                nutrition: null,
                micro: null,
                healthScore: null
            };
        return {...item, fragment};
    });

const isProblem = (item) => item.foodId == null;

// ==========================================================================
// 8. NUMERIC MASKS
// ==========================================================================

const normalizeNumber = (v, max, decimals) => {
    v = v.replace(",", ".").replace(/[^\d.]/g, "");
    const i = v.indexOf(".");
    if (i >= 0) {
        v = decimals
            ? v.slice(0, i + 1) +
            v
                .slice(i + 1)
                .replace(/\./g, "")
                .slice(0, decimals)
            : v.slice(0, i);
    }
    v = v.replace(/^0+(?=\d)/, "");
    while (v && +v > max) v = v.slice(0, -1);
    return v.replace(".", ",");
};

const parseNumber = (s) => {
    const v = Number(s.replace(",", "."));
    return s.trim() && Number.isFinite(v) ? v : null;
};

const maskNumber = (input, max, decimals) => {
    input.addEventListener("input", () => {
        input.value = normalizeNumber(input.value, max, decimals);
    });
    input.addEventListener("paste", (e) => {
        e.preventDefault();
        input.value = normalizeNumber(
            e.clipboardData.getData("text"),
            max,
            decimals,
        );
        input.dispatchEvent(new Event("input"));
    });
};

// ==========================================================================
// 9. DOM LINKS
// ==========================================================================

/* --- Pages and navigation --- */
const pages = {
    diary: $("diary-page"),
    meal: $("meal-page"),
    dish: $("dish-page"),
    stats: $("stats-page"),
    person: $("person-page"),
    settings: $("settings-page"),
};

const nav = $("nav");
const navBar = $("nav-bar");
const navLinks = {
    diary: $("nav-diary"),
    meal: $("add-meal"),
    stats: $("nav-stats"),
    person: $("nav-person"),
    settings: $("nav-settings"),
};

/* --- Diary --- */
const calendar = $("calendar");
const calendars = $("calendars");
const chosenDay = $("chosen-day");
const dayMeals = $("day-meals");

/* --- Eating --- */
const mealDate = $("meal-date");
const mealTime = $("meal-time");
const mealType = $("meal-type");
const mealText = $("meal-text");
const clearText = $("clear-text");
const iconPhoto = $("icon-photo");
const iconVoice = $("icon-voice");
const iconSearch = $("icon-search");
const iconStar = $("icon-star");
const iconPlus = $("icon-plus");
const photoInput = $("photo-input");
const mealItems = $("meal-items");
const mealTotal = $("meal-total");
const tagButtons = $("tag-buttons");
const editTagsButton = $("edit-tags");
const noteBlock = $("note-block");
const mealNote = $("meal-note");
const mealDelete = $("meal-delete");
const mealSame = $("meal-same");
const confirmButton = $("confirm");
const cancelButton = $("cancel");

/* --- Product / recipe --- */
const dishKind = $("dish-kind");
const dishName = $("dish-name");
const dishSuggestion = $("dish-suggestion");
const dishBasis = $("dish-basis");
const dishServing = $("dish-serving-grams");
const dishYieldField = $("dish-yield-field");
const dishYield = $("dish-yield");
const dishInputs = Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, $(`dish-${k}`)]));
const toggleMicro = $("toggle-micro");
const dishMicro = $("dish-micro");
const dishMicroMode = $("dish-micro-mode");
const dishVitamins = $("dish-vitamins");
const dishMinerals = $("dish-minerals");
const dishAllergens = $("dish-allergens");
const ingredientsBlock = $("ingredients-block");
const addIngredient = $("add-ingredient");
const ingredientsList = $("ingredients-list");
const ingredientsTotal = $("ingredients-total");
const dishTags = $("dish-tags");
const dishArchive = $("dish-archive");
const dishSave = $("dish-save");
const dishCancel = $("dish-cancel");

/* --- Overlay and modal window --- */
const overlay = $("overlay");
const modal = $("modal");
const question = $("question");
const modalYes = $("modal-yes");
const modalNo = $("modal-no");

/* --- Search --- */
const searchSheet = $("search-sheet");
const searchInput = $("search-input");
const searchClear = $("search-clear");
const searchTabs = $("search-tabs");
const searchResults = $("search-results");
const searchBack = $("search-back");

/* --- Portion --- */
const portionSheet = $("portion-sheet");
const portionTitle = $("portion-title");
const portionGrams = $("portion-grams");
const portionMinus = $("portion-minus");
const portionPlus = $("portion-plus");
const portionCreate = $("portion-create");
const portionDelete = $("portion-delete");
const portionConfirm = $("portion-confirm");

/* --- Tags --- */
const tagsSheet = $("tags-sheet");
const tagInput = $("tag");
const createTagButton = $("create-tag");
const tagActions = $("tag-actions");
const closeTags = $("close-tags");
const applyTags = $("apply-tags");

/* --- Date/Time picker --- */
const whenPicker = $("when-picker");
const whenCalendar = $("when-calendar");
const whenDays = $("when-days");
const clock = $("clock");
const hand = $("hand");
const line = $("line");
const white = $("white");
const black = $("black");
const dayButton = $("day");
const hourButton = $("hour");
const minuteButton = $("minute");
const closeWhen = $("close-when");
const applyWhen = $("apply-when");

/* --- Profile --- */
const logRings = $("log-rings");
const birthdateInput = $("birthdate");
const sexInput = $("sex");
const heightInput = $("height");
const weightInput = $("weight");
const activityInput = $("activity");
const activityLevel = $("activity-level");
const personAllergens = $("person-allergens");

const TARGET_KEYS = ["sleep", "steps", "water", "weight"];
const GOAL_KEYS = ["calories", "protein", "fat", "carbs", "fiber", "sugar", "salt", "satFat"];
const targetInput = Object.fromEntries(TARGET_KEYS.map((k) => [k, $(`target-${k}`)]));
const goalInput = Object.fromEntries(GOAL_KEYS.map((k) => [k, $(`goal-${k}`)]));
const calculatedInputs = {...targetInput, ...goalInput};

const exportButton = $("export");
const importButton = $("import");
const importInput = $("import-input");
const resetButton = $("reset");
const storageStatus = $("storage-status");
const backupButton = $("backup");
const backupBox = $("backup-box");
const backupStatus = $("backup-status");
const backupKeyLine = $("backup-key");
const backupCopy = $("backup-copy");
const restoreButton = $("restore");
const restoreBox = $("restore-box");
const restoreKey = $("restore-key");
const restoreApply = $("restore-apply");
const startDone = $("start-done");

/* --- Day details --- */
const dayRings = $("day-rings");
const dayMicro = $("day-micro");

/* --- Logs --- */
const logSheet = $("log-sheet");
const logTitle = $("log-title");
const logValue = $("log-value");
const logUnit = $("log-unit");
const closeLog = $("close-log");
const applyLog = $("apply-log");
const logMinus = $("log-minus");
const logPlus = $("log-plus");

/* --- Statistics --- */
const periodArea = $("period");
const rangeArea = $("range");
const rangeLabel = $("range-label");
const chartTip = $("chart-tip");

// ==========================================================================
// 10. LANGUAGE
// ==========================================================================

const setLanguage = () => {
    lang = navigator.language.toLowerCase().startsWith("ru") ? "ru" : "en";
    document.documentElement.lang = lang;
    S = translations[lang];
    phrases = Object.fromEntries(["brand", "cook", "equipment"].map((k) =>
        [k, Object.fromEntries(Object.entries(S[`${k}Phrases`]).map(([phrase, key]) => [normalizePhrase(phrase), key]))]));
    brandWords = new Set(Object.keys(phrases.brand).flatMap((phrase) => phrase.split(" ")));

    document
        .querySelectorAll("[data-i18n]")
        .forEach((el) => (el.textContent = S[el.dataset.i18n]));
    document
        .querySelectorAll("[data-i18n-placeholder]")
        .forEach((el) => (el.placeholder = S[el.dataset.i18nPlaceholder]));
    document
        .querySelectorAll("[data-i18n-title]")
        .forEach((el) => (el.title = S[el.dataset.i18nTitle]));
    document
        .querySelectorAll("[data-i18n-aria-label]")
        .forEach((el) =>
            el.setAttribute("aria-label", S[el.dataset.i18nAriaLabel]),
        );

    whenCalendar.firstElementChild.innerHTML = S.wds
        .map((w) => `<span>${w}</span>`)
        .join("");

};

// ==========================================================================
// 11. STORAGE
// ==========================================================================

const read = (key, fallback) => {
    try {
        const value = localStorage.getItem(key);
        return value == null ? fallback : JSON.parse(value);
    } catch {
        console.warn(`localStorage: cannot read ${key}`);
        return fallback;
    }
};

const write = (key, value) => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        showMessage(S.storageError);
        return false;
    }
};

const invalidate = () => {
    calendarPages = {};
    foodsCounter = null;
};

const sortMeals = () => meals.sort((a, b) => a.eaten - b.eaten);

// An item is stored as food id and grams: loadMeals takes the values from the food, so editing a food
// changes the past days too
const storedMeals = () => meals.map((m) => ({...m, items: m.items.map(({foodId, grams}) => ({foodId, grams}))}));

// Items with the current values of their foods
const makeItems = (items) => items.map(({foodId, grams}) => makeItem(findFood(foodId), grams));

const saveMeals = () => {
    invalidate();
    write("meals", storedMeals());
    sortMeals();
};

const saveFoods = () => write("foods", foods);
const saveTags = () => write("tags", tags);
const saveFavorites = () => write("favorites", favorites);
const saveRecents = () => write("recents", recents);

// age is derived from birthdate and not stored
const personToStore = () => {
    const {age, ...stored} = person;
    return stored;
};

const savePerson = () => {
    updatePerson();
    invalidate();
    write("person", personToStore());
};

const loadPerson = () => {
    // Defaults fill keys added later, such as allergens
    person = {...DEFAULT_PERSON, ...read("person", {})};
    updatePerson();
};

const loadMeals = () => {
    meals = read("meals", []).filter(Boolean);
    meals.forEach((m) => (m.items = makeItems(m.items)));
    sortMeals();
};

const loadFoods = () => {
    foods = read("foods", []).filter(Boolean);
    foods.forEach((f) => {
        // Earlier versions saved custom foods with the ru name only and without allergens
        f.en = f.en || f.ru;
        f.allergens = f.allergens || [];
        f.healthScore = computeHealth(f.nutrition, f.micro);
    });
};

const loadLogs = () => {
    Object.keys(logs).forEach((k) => (logs[k] = read(k, [])));
};

const loadTags = () => {
    tags = read("tags", [...S.defaultTags]).filter(Boolean);
    favorites = read("favorites", []);
    recents = read("recents", []);
};

const loadAll = () => {
    invalidate();
    loadPerson();
    loadFoods();
    loadMeals();
    loadLogs();
    loadTags();
};

const MAX_RECENT = 50;

const updateRecents = (items) => {
    const now = Date.now();

    const dst = [];
    const foodIds = new Set();

    for (const {foodId, grams} of items) {
        if (foodId == null || foodIds.has(foodId)) continue;
        dst.push({foodId, grams, date: now})
        foodIds.add(foodId);
    }
    for (const q of recents) {
        if (foodIds.has(q.foodId)) continue;
        dst.push(q);
        if (dst.length === MAX_RECENT) break;
    }
    recents = dst;
    saveRecents();
};

/* --- Export and import --- */

// All the data for the export file and the copy on the server
const appData = () => ({
    app: APP_NAME,
    exported: Date.now(),
    meals: storedMeals(),
    foods,
    person: personToStore(),
    ...logs,
    tags,
    favorites,
    recents,
});

const exportData = () => {
    const blob = new Blob([JSON.stringify(appData())], {type: "application/json"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${APP_NAME}-${getDateKey(new Date())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

const validImport = (data) => {
    try {
        const {sex, height, weight, activity, birthdate} = data.person;
        return (
            data.app === APP_NAME &&
            // Earlier versions exported an empty birthdate as false/null
            [height, weight, activity, sex, birthdate || 0].every(Number.isFinite) &&
            STORAGE_KEYS.every((k) => k === "person" || Array.isArray(data[k])) &&
            data.meals.every(
                (m) =>
                    Number.isFinite(m.created) &&
                    Number.isFinite(m.eaten) &&
                    Array.isArray(m.items),
            )
        );
    } catch {
        return false;
    }
};

const importData = (data) => {
    if (!STORAGE_KEYS.every((k) => write(k, data[k]))) return;
    // The imported profile ends the start screen
    document.body.classList.remove("start");
    loadAll();
    date = new Date();
    calendarDate = new Date(date);
    renderPage("diary");
};

// The key of the copy goes too: the device may go to another person; the copy on the server expires in 7 days
const resetData = () => {
    [...STORAGE_KEYS, "starterFoods", "backupKey"].forEach((k) => localStorage.removeItem(k));
    restoreKey.value = "";
    loadAll();
    loadStarterFoods();
    date = new Date();
    calendarDate = new Date(date);
    renderPage("diary");
};

// ==========================================================================
// 12. PHOTOS (recognition only: a photo is never kept)
// ==========================================================================

const loadImage = (file) =>
    new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve(img);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("loadImage"));
        };
        img.src = url;
    });

// JPEG of at most PHOTO_MAX_WIDTH px, base64
const photoBase64 = async (file) => {
    const source = await createImageBitmap(file).catch(() => loadImage(file));
    const scale = Math.min(1, PHOTO_MAX_WIDTH / Math.max(source.width, source.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(source.width * scale);
    canvas.height = Math.round(source.height * scale);
    canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", PHOTO_QUALITY).split(",")[1];
};

// The meal on the photo in words of the app language; null when it fails
const recognizePhoto = async (file) => {
    try {
        const body = JSON.stringify({lang, image: await photoBase64(file)});
        const res = await fetch(RECOGNIZE_API_URL, {method: "POST", body});
        return res.ok ? (await res.json()).text : null;
    } catch {
        return null;
    }
};

// ==========================================================================
// 13. NAVIGATION, SHEETS, MODAL WINDOW
// ==========================================================================

const renderPage = (name, withLink = true) => {
    hideTip();
    if (page) page.classList.add("hidden");
    if (link) {
        link.classList.remove("active");
        link.removeAttribute("aria-current");
    }

    page = pages[name];
    link = withLink ? navLinks[name] : null;
    // The key of the copy and the field for a key are on screen only until another page opens
    backupBox.classList.add("hidden");
    restoreBox.classList.add("hidden");

    page.classList.remove("hidden");
    if (link) {
        link.classList.add("active");
        link.setAttribute("aria-current", "page");
    }
    navBar.classList.toggle("hidden", name === "meal" || name === "dish");
    window.scrollTo(0, 0);

    if (name === "diary") renderDiary();
    else if (name === "stats") {
        renderRange();
        renderStats();
    } else if (name === "person") {
        renderPerson();
    } else if (name === "settings") {
        renderStorageStatus();
    }
};

nav.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button || button === link) return;
    renderPage(button.dataset.page);
};

navLinks.meal.onclick = () => openMeal(newMeal(), true);

let openedSheet = null;

const openSheet = (sheet) => {
    closeSheet();
    openedSheet = sheet;
    overlay.classList.add("open");
    openedSheet.classList.add("open");
};

const closeSheet = () => {
    if (!openedSheet) return;
    openedSheet.classList.remove("open");
    overlay.classList.remove("open");
    openedSheet = null;
};

overlay.onclick = closeSheet;

let onModalYes = null;

const showModal = (text, onYes) => {
    question.textContent = text;
    onModalYes = onYes;
    modalYes.textContent = onYes ? S.yes : "OK";
    modalNo.classList.toggle("hidden", !onYes);
    modal.hidden = false;
};

const showMessage = (text) => showModal(text, null);

const closeModal = () => {
    modal.hidden = true;
    onModalYes = null;
};

modalYes.onclick = () => {
    const callback = onModalYes;
    closeModal();
    callback?.();
};
modalNo.onclick = closeModal;
modal.onclick = (e) => {
    if (e.target === modal) closeModal();
};

document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!modal.hidden) closeModal();
    else closeSheet();
});

/* --- Segments --- */

const setSegment = (segment, value, attr) => {
    const buttons = [...segment.querySelectorAll("button")];
    const i = Math.max(
        0,
        buttons.findIndex((b) => b.dataset[attr] === String(value)),
    );
    segment.style.setProperty("--n", String(buttons.length));
    segment.style.setProperty("--i", String(i));
    buttons.forEach((b, j) => b.classList.toggle("active", j === i));
};

const onSegment = (segment, attr, callback) => {
    segment.addEventListener("click", (e) => {
        const button = e.target.closest("button");
        if (!button || button.classList.contains("active")) return;
        setSegment(segment, button.dataset[attr], attr);
        callback(button.dataset[attr]);
    });
};

const onChips = (chips, callback) => {
    chips.addEventListener("click", (e) => {
        const button = e.target.closest("button");
        if (!button) return;
        [...chips.children].forEach((b) => b.classList.toggle("selected", b === button));
        callback(button.dataset.mode);
    });
};

const healthBar = (score) =>
    score == null
        ? ""
        : `<div class="health-bar" style="--score:${Math.round(score)};--color:${healthColor(score)}"></div>`;

// ==========================================================================
// 14. DIARY
// ==========================================================================

const getMeals = (key) => meals.filter(q => q.key === key);
const sumMeals = (key) => sumItems(getMeals(key).flatMap((m) => m.items));

const getPrevValue = (kind, key) => logs[kind].findLast((q) => q.key < key)?.value;

// The day's record; weight falls back to the nearest one before or after, then the profile
const getValue = (kind, key) =>
    logs[kind].findLast((q) => q.key === key)?.value ||
    (kind === "weight"
        ? getPrevValue(kind, key) || logs[kind].find((q) => q.key > key)?.value || person.weight
        : 0);

/* --- Calendar --- */

const getMarkHtml = (s) => {
    if (!s) return "";
    const ratio = s.calories / person.goals.calories;
    const size = Math.min(64, 16 + 24 * ratio);
    return `<i style="width:${size}px;height:${size}px;background:${healthColor(s.healthScore)}"></i>`;
};

// The first day of the calendar month shifted by delta months
const pageMonth = (delta) =>
    new Date(calendarDate.getFullYear(), calendarDate.getMonth() + delta, 1);

const addPageMonth = (delta) => (calendarDate = pageMonth(delta));

const getCalendarPage = (delta = 0) => {
    const month = pageMonth(delta);
    const y = month.getFullYear();
    const m = month.getMonth();
    const k = 100 * y + m;

    if (calendarPages[k]) return calendarPages[k];

    const first = (new Date(y, m, 1).getDay() + 6) % 7;
    const last = new Date(y, m + 1, 0).getDate();
    const todayKey = getDateKey(today);
    const dateKey = getDateKey(date);

    const dayHtml = (n) => {
        const key = getDateKey(new Date(y, m, n));
        const s = sumMeals(key);
        const color = key > todayKey ? "--help" : "--text";
        return `<button><span style="color: var(${color})" class="${key === dateKey ? "big" : ""}">${n}</span>${getMarkHtml(s)}</button>`;
    };

    let days =
        S.wds.map((w) => `<span>${w}</span>`).join("") +
        '<span class="empty"></span>'.repeat(first);
    for (let i = 1; i <= last; i++) days += dayHtml(i);

    const dst = document.createElement("DIV");
    dst.className = "calendar";
    dst.innerHTML = `
        <div class="small help center top-20">${S.calendarNorm(getNormStreak())}</div>
        <h2 class="row">
            <button class="prev" aria-label="${S.previous}"><svg><use href="sprite.svg#prev"></use></svg></button>
            <span class="big">${S.months[m]} ${y}</span>
            <button class="next" aria-label="${S.next}"><svg><use href="sprite.svg#next"></use></svg></button>
        </h2>
        <div class="days">${days}</div>`;
    calendarPages[k] = dst;
    return dst;
};

const renderPageCalendar = () => {
    calendar.replaceChildren(getCalendarPage());
    chosenButton = calendar.querySelector(".days .big");
};

calendar.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;

    if (button.classList.contains("prev") || button.classList.contains("next")) {
        addPageMonth(button.classList.contains("prev") ? -1 : 1);
        return renderPageCalendar();
    }

    if (chosenButton) chosenButton.classList.remove("big");
    chosenButton = button.firstElementChild;
    chosenButton.classList.add("big");

    date = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth(),
        +chosenButton.textContent,
        12,
    );
    renderDay();
});

/* --- Swipe between months --- */

let startX = null;
let dragging = false;
let shift = 0;
let delta = 0;
let width = 0;

const MIN_SHIFT = 10;
const MAX_SHIFT = 40;

const renderCalendars = () => {
    width = calendar.clientWidth + 30;
    calendars.style.setProperty("--width", `${calendar.clientWidth}px`);
    calendars.replaceChildren(
        getCalendarPage(-1),
        getCalendarPage(),
        getCalendarPage(1),
    );
    calendar.replaceChildren(calendars);
    calendars.style.transition = "none";
    calendars.style.transform = `translateX(-${width}px)`;
};

calendars.addEventListener("transitionend", () => {
    addPageMonth(delta);
    renderPageCalendar();
});

calendar.addEventListener("pointerdown", (e) => {
    startX = e.clientX;
    delta = 0;
    dragging = false;
});

calendar.addEventListener("pointermove", (e) => {
    if (startX === null) return;

    shift = e.clientX - startX;

    if (!dragging) {
        if (Math.abs(shift) < MIN_SHIFT) return;
        dragging = true;

        delta = shift > 0 ? -1 : 1;
        startX -= delta * MIN_SHIFT;
        shift += delta * MIN_SHIFT;

        renderCalendars();
        calendar.setPointerCapture(e.pointerId);
    }
    calendars.style.transform = `translateX(${shift - width}px)`;
});

const stopDragging = () => {
    if (startX === null) return;
    startX = null;

    if (!dragging) return;
    dragging = false;

    delta = Math.abs(shift) > MAX_SHIFT ? (shift > 0 ? -1 : 1) : 0;

    calendars.style.transition = `transform 0.2s ease`;
    calendars.style.transform = `translateX(-${width + delta * width}px)`;
};

calendar.addEventListener("pointerup", stopDragging);
calendar.addEventListener("pointercancel", stopDragging);

/* --- Summary, logs, meal list --- */

const mealHtml = (m) => {
    const s = sumItems(m.items);
    const names = m.items.map((i) => clean(i.name)).join(", ");
    // «Дома, Перед экраном»
    const tagText = m.tags.map((t) => clean(t)).join(", ");
    return `<button class="meal" data-created="${m.created}">
        ${tagText ? `<div class="tags accent">${tagText}</div>` : ""}
        <div class="row gap-10">
            <span class="time mono">${getTimeText(m.eaten)}</span>
            <span class="type small help">${S.mealTypes[m.type]}</span>
            <span class="cal mono right">${fmt(s.calories)} ${S.kcal}</span>
        </div>
        <div class="items small help">${names}</div>
        ${healthBar(s.healthScore)}
    </button>`;
};

const renderDayMeals = () => {
    const src = getMeals(getDateKey(date));
    dayMeals.innerHTML = src.length
        ? src.map(mealHtml).join("")
        : `<div class="small help center pad-20">${S.noRecords}</div>`;
};

const renderDay = () => {
    chosenDay.textContent = getDateText(date, S.monthsGenitive);
    renderDayMeals();
    renderLogRings();
    renderDayRings();
    renderDayMicro();
};

const renderDiary = () => {
    calendarDate = new Date(date);
    calendarDate.setDate(1);
    renderPageCalendar();
    renderDay();
};

dayMeals.onclick = (e) => {
    const button = e.target.closest("button.meal");
    if (!button) return;
    const created = +button.dataset.created;
    openMeal(structuredClone(meals.find((m) => m.created === created)), false);
};

// ==========================================================================
// 15. DAY LOG (#log-sheet)
// ==========================================================================

let logKind = null;

const openLogSheet = (kind) => {
    logKind = kind;
    const {decimals} = LOGS[kind];
    // A new day starts from the day before: steps, sleep and water change little from day to day
    const value = getValue(kind, getDateKey(date)) || getValue(kind, getDateKey(addDays(date, -1)));
    logTitle.textContent = S[kind];
    logUnit.textContent = S.logUnits[kind];
    logValue.value = fmt(value, decimals);
    logValue.inputMode = decimals ? "decimal" : "numeric";
    openSheet(logSheet);
};

logValue.addEventListener("input", () => {
    const {max, decimals} = LOGS[logKind];
    logValue.value = normalizeNumber(logValue.value, max, decimals);
});

const shiftLogValue = (diff) => {
    const {max, decimals} = LOGS[logKind];
    logValue.value = fmt(clamp((parseNumber(logValue.value) || 0) + diff, 0, max), decimals);
};

logMinus.onclick = () => shiftLogValue(-LOGS[logKind].step);
logPlus.onclick = () => shiftLogValue(LOGS[logKind].step);

const updatePersonWeight = () => {
    logs.weight.sort((a, b) => a.key - b.key);
    person.weight = logs.weight.at(-1).value;
};

applyLog.onclick = () => {
    const key = getDateKey(date);
    const value = parseNumber(logValue.value);

    // An empty or zero value removes the day's record
    logs[logKind] = logs[logKind].filter(q => q.key !== key);
    if (value) logs[logKind].push({key, date: Date.now(), value});

    if (logKind === "weight" && logs.weight.length) {
        updatePersonWeight();
        savePerson();
        renderPerson();
    }
    write(logKind, logs[logKind]);

    closeSheet();
    renderDiary();
};

closeLog.onclick = closeSheet;

// ==========================================================================
// 16. DETAILS OF THE DAY (#stats-sheet)
// ==========================================================================

const RING_LENGTH = 2 * Math.PI * 28;

// Micronutrients as % of the daily value
const microEntries = (micro, keys = MICRO_KEYS) =>
    keys.map((k) => ({
        label: S[k],
        value: (micro[k] / MICRO_NORMALS[k]) * 100,
    }));

// Horizontal bars: the bar takes count / total of the width, text goes after it
const hBarsHtml = (entries) =>
    entries
        .map(
            ({label, count, total, text, color}) => `
    <div class="h-col">
        <div class="h-label">${label}</div>
        <div class="h-value" style="--count:${count};--total:${total}">
            <div class="h-bar" style="--color:${color}"></div>
            <span class="h-number">${text}</span>
        </div>
    </div>`,
        )
        .join("");

// Red below half of the daily value, yellow below the full one, green from it
const microColor = (value) =>
    value < 50 ? "var(--red)" : value < 100 ? "var(--yellow)" : "var(--green)";

const microBarsHtml = (entries) =>
    hBarsHtml(
        entries.map(({label, value}) => ({
            label,
            count: Math.min(150, value),
            total: 150,
            text: `${fmt(value)}%`,
            color: microColor(value),
        })),
    );

// The day's foods with their allergens (those marked in the profile in red), then vitamins and
// minerals
const renderDayMicro = () => {
    const d = getDateKey(date);
    const s = sumMeals(d);
    if (!s) return (dayMicro.innerHTML = "");

    // Each food once, by name
    const foodAllergens = new Map(getMeals(d).flatMap((m) => m.items).map((i) => [clean(i.name), itemAllergens(i)]));
    const allergenText = (a) => {
        const label = S.allergenNames[a].toLowerCase();
        return person.allergens.includes(a) ? `<span class="red">${label}</span>` : label;
    };
    const allergens = [...foodAllergens]
        .filter(([, list]) => list.length)
        .map(([name, list]) =>
            `<div class="small"><span class="help">${name} —</span> ${ALLERGENS.filter((a) => list.includes(a)).map(allergenText).join(", ")}</div>`)
        .join("");

    dayMicro.innerHTML = `
        ${allergens && `<h3 class="caption">${S.allergens}</h3>${allergens}`}
        <h3 class="caption">${S.vitamins}</h3>${microBarsHtml(microEntries(s.micro, VITAMIN_KEYS))}
        <h3 class="caption">${S.minerals}</h3>${microBarsHtml(microEntries(s.micro, MINERAL_KEYS))}`;
};

// ==========================================================================
// 17. MEAL PAGE
// ==========================================================================

let meal = null;
let mealTags = new Set();
let typeTouched = false;
let cloudMealNames = "";
// Answers of the cloud by piece of text: {food, grams}, or null when it gave no new food
const cloudAnswers = new Map();

const autoType = (eaten) => {
    const h = new Date(eaten).getHours();
    if (h >= 5 && h <= 10) return BREAKFAST;
    if (h >= 11 && h <= 15) return LUNCH;
    if (h >= 16 && h <= 20) return DINNER;
    return SNACK;
};

const newMeal = () => {
    const now = new Date();
    const eaten = new Date(date);
    eaten.setHours(now.getHours(), now.getMinutes(), 0, 0);
    return {
        eaten: eaten.getTime(),
        key: getDateKey(eaten),
        type: autoType(eaten),
        items: [],
        tags: [],
        note: "",
    };
};

const openMeal = (m, isNew) => {
    cloudMealNames = "";
    cloudAnswers.clear();
    meal = m;
    mealTags = new Set(meal.tags);
    typeTouched = !isNew;

    mealText.value = "";
    growMealText();
    clearText.classList.add("hidden");
    mealNote.value = meal.note;
    noteBlock.open = !!meal.note;
    mealDelete.classList.toggle("hidden", !meal.created);

    renderPage("meal", isNew);
    renderMeal();
};

const renderMealHeader = () => {
    mealDate.textContent = getDateText(meal.eaten);
    mealTime.textContent = getTimeText(meal.eaten);
    mealType.textContent = S.mealTypes[meal.type];
    renderSameMeal();
};

/* --- Repeating a meal --- */

let sameMeal = null;

// A new empty meal offers the last meal of its type in the 7 days before: «Овсянка, Кофе»
const renderSameMeal = () => {
    const weekAgo = getDateKey(addDays(meal.eaten, -7));
    sameMeal = meal.created || meal.items.length || mealText.value.trim()
        ? null
        : meals.findLast((m) => m.type === meal.type && m.key < meal.key && m.key >= weekAgo);
    mealSame.classList.toggle("hidden", !sameMeal);
    if (!sameMeal) return;
    mealSame.textContent = sameMeal.items.map((i) => clean(i.name)).join(", ");
};

// The same foods, grams and tags
mealSame.onclick = () => {
    meal.items = makeItems(sameMeal.items);
    sameMeal.tags.forEach((t) => mealTags.add(t));
    renderItems();
    renderMealTags();
};

const renderMeal = () => {
    renderMealHeader();
    renderItems();
    renderMealTags();
};

mealType.onclick = () => {
    typeTouched = true;
    meal.type =
        MEAL_TYPES[(MEAL_TYPES.indexOf(meal.type) + 1) % MEAL_TYPES.length];
    renderMealHeader();
};

mealDate.onclick = () => openWhenPicker(toDay);
mealTime.onclick = () => openWhenPicker(toHour);

/* --- Text and parsing --- */

const applyParse = () => {
    const parsed = parseMeal(mealText.value);
    const old = meal.items.filter((i) => i.fragment != null);
    const keep = meal.items.filter((i) => i.fragment == null);
    const used = new Set();

    const next = parsed.map((item) => {
        const same = old.find((o) => !used.has(o) && o.fragment === item.fragment);
        if (!same) return item;
        used.add(same);
        if (same.foodId == null && item.foodId != null) {
            // Grams the user has not changed follow the food: 3 pieces of its piece size
            const {count, unit} = parseQuantity(same.fragment);
            const grams = same.grams === toGrams(count, unit, null) ? item.grams : same.grams;
            return {...item, grams, fragment: same.fragment};
        }
        return same;
    });

    meal.items = [...keep, ...next];
    renderItems();
    loadCloudItems();
};

// The cloud is asked for unresolved items (without a local match or with a weak one) and for pieces split
// by «и», «с» («хлеб с маслом» may be one food); the answers are applied by parsing again, which keeps the
// items the user has changed
const loadCloudItems = async () => {
    const joined = splitPieces(mealText.value).filter((piece) => splitJoined(piece).length > 1);
    // A part split by quantities is asked whole too: the cloud may know the name with its number
    const split = splitParts(mealText.value).filter((part) => splitPieces(part).length > 1);
    const queries = [...new Set([...meal.items.filter(isProblem).map((item) => item.fragment), ...joined, ...split])]
        .filter((q) => q && !cloudAnswers.has(q));
    if (!queries.length) return;

    const key = queries.join(",");
    if (cloudMealNames === key) return;
    cloudMealNames = key;

    const answers = await Promise.all(queries.map((q) => fetchCloudFood(q, joined.includes(q))));
    if (!meal) return;
    // The food of the user or of the session with the id of the answer takes its place, with the grams of the cloud
    // («тарелка борща» → the starter борщ); without a food (none found, no network, another food of the same name) null
    queries.forEach((q, i) => {
        const answer = answers[i];
        const food = answer &&
            (mergeCloudFood(answer.food) ? answer.food : getActiveFoods().find((f) => f.id === answer.food.id));
        cloudAnswers.set(q, food ? {food, grams: answer.grams, whole: answer.whole} : null);
    });
    applyParse();
};

const parseLater = debounce(applyParse, 400);

// Auto-grow fallback for browsers without CSS field-sizing
const growMealText = () => {
    if (CSS.supports("field-sizing: content")) return;
    mealText.style.height = "auto";
    mealText.style.height = `${mealText.scrollHeight}px`;
};

mealText.addEventListener("input", () => {
    clearText.classList.toggle("hidden", !mealText.value);
    growMealText();
    renderSameMeal();
    parseLater();
});

mealText.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        parseLater.flush();
        mealText.blur();
    }
});

clearText.onclick = () => {
    mealText.value = "";
    clearText.classList.add("hidden");
    growMealText();
    applyParse();
    mealText.focus();
};

// Speech and photo recognition add their text to the meal text
const appendMealText = (text) => {
    const current = mealText.value.trim();
    mealText.value = current ? `${current}, ${text}` : text;
    clearText.classList.remove("hidden");
    growMealText();
    applyParse();
};

/* --- Voice --- */

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!Recognition) iconVoice.classList.add("hidden");

iconVoice.onclick = () => {
    // Double tap protection: do not start the second recognition
    if (iconVoice.classList.contains("listening")) return;

    const recognition = new Recognition();
    recognition.lang = S.locale;
    recognition.interimResults = false;
    recognition.onresult = (e) => appendMealText(e.results[0][0].transcript);
    // Also after an error
    recognition.onend = () => iconVoice.classList.remove("listening");
    iconVoice.classList.add("listening");
    recognition.start();
};

/* --- Photo --- */

iconPhoto.onclick = () => photoInput.click();

// The photo only goes to the recognition function, like speech its text joins the meal text
photoInput.onchange = async () => {
    const file = photoInput.files[0];
    photoInput.value = "";
    if (!file) return;
    iconPhoto.classList.add("listening");
    const text = await recognizePhoto(file);
    iconPhoto.classList.remove("listening");
    if (!meal) return;
    if (!text) return showMessage(S.photoError);
    appendMealText(text);
};

/* --- Quick search lists --- */

const recentPicks = () =>
    recents
        .map((r) => ({food: findFood(r.foodId), grams: r.grams}))
        .filter((p) => p.food && !p.food.archived)
        .slice(0, 10);

const frequentPicks = () => {
    updateFoodsCounter();
    return [...foodsCounter.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([id]) => findFood(id))
        .filter((f) => f && !f.archived)
        .slice(0, 10)
        .map((food) => ({food, grams: food.servingGrams || DEFAULT_SERVING}));
};

/* --- Items --- */

// Values apart by a gap instead of commas (.spaced): «184 ккал   Б 7   Ж 1   У 40»
const spacedHtml = (parts) => `<span class="spaced">${parts.map((t) => `<span>${t}</span>`).join("")}</span>`;

const macrosHtml = (n, g = 1) => spacedHtml([
    `${fmt(n.calories * g)} ${S.kcal}`,
    `${S.protein[0]} ${fmt(n.protein * g)}`,
    `${S.fat[0]} ${fmt(n.fat * g)}`,
    `${S.carbs[0]} ${fmt(n.carbs * g)}`,
]);

const itemHtml = (item, i) => {
    const n = item.nutrition;
    const g = item.grams / 100;
    const info = n
        ? `<span class="help right">${macrosHtml(n, g)}</span>`
        : `<span class="red">${S.notFound}</span>`;
    // An unresolved item has no food
    const food = findFood(item.foodId);
    const allergic = userAllergens(food).length;
    const brand = food && S.brandNames[food.brand];
    const details = food ? foodDetails(food) : "";
    // The name, its brand and under them the cooking methods
    const name = clean(item.name) +
        (brand ? ` <span class="brand small accent">${brand}</span>` : "") +
        (details ? `<span class="details small help">${details}</span>` : "");
    return `<div class="card-item ${isProblem(item) ? "bad" : ""}" data-i="${i}" role="button" tabindex="0">
        <div class="row gap-10">
            <div class="name ${allergic ? "red" : ""}">${name}</div>
            <div class="grams mono">${item.grams} ${S.g}</div>
        </div>
        <div class="row small mono">${info}</div>
        ${healthBar(item.healthScore)}
    </div>`;
};

const renderItems = () => {
    const s = sumItems(meal.items);
    mealItems.innerHTML = meal.items.map((item, i) => itemHtml(item, i)).join("");

    mealTotal.innerHTML = meal.items.length > 1
        ? `<div class="small help mono">${macrosHtml(s)}</div><div>${fmt(s.grams)} ${S.g}</div>`
        : "";
    renderCta();
    renderSameMeal();
};

const openItemCreation = (i) => {
    const item = meal.items[i];
    openDishPage({name: item.name, action: {type: "replace", index: i}});
};

const openItem = (card) => {
    const i = +card.dataset.i;
    if (isProblem(meal.items[i])) openItemCreation(i);
    else openPortion(i);
};

mealItems.onclick = (e) => {
    const card = e.target.closest(".card-item");
    if (card) openItem(card);
};

mealItems.onkeydown = (e) => {
    const card = e.target.closest(".card-item");
    if (card && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        openItem(card);
    }
};

/* --- Tags --- */

// Chips of tags or allergens: the label of each value, the value itself in data-tag
const renderChips = (container, values, selected, label = clean) => {
    container.innerHTML = values
        .map((v) => `<button type="button" class="tap ${selected.has(v) ? "selected" : ""}">${label(v)}</button>`)
        .join("");
    [...container.children].forEach((button, i) => (button.dataset.tag = values[i]));
};

const allergenName = (a) => S.allergenNames[a];

// The meal's own tags follow the common ones
const renderMealTags = () => renderChips(tagButtons, [...new Set([...tags, ...mealTags])], mealTags);

const addFoodTags = (food) => {
    food.tags.forEach((tag) => mealTags.add(tag));
    renderMealTags();
};

// Shared chip handler for meal tags and the product editor
const bindTagChips = (container, getSet) =>
    container.addEventListener("click", (e) => {
        const button = e.target.closest("button");
        if (!button) return;
        const tag = button.dataset.tag;
        const set = getSet();
        set.has(tag) ? set.delete(tag) : set.add(tag);
        button.classList.toggle("selected");
    });

bindTagChips(tagButtons, () => mealTags);

/* --- CTA --- */

const renderCta = () => {
    const n = meal.items.filter(isProblem).length;
    confirmButton.disabled = !meal.items.length;
    confirmButton.setAttribute("aria-label", n ? S.checkItems(n) : S.confirm);
};

const saveMeal = () => {
    meal.items = meal.items.map(({fragment, ...item}) => item);
    meal.tags = [...mealTags];
    meal.note = mealNote.value.trim();
    keepFoods(meal.items.map((i) => i.foodId));

    if (meal.created) {
        const i = meals.findIndex((m) => m.created === meal.created);
        meals[i] = meal;
    } else {
        meal.created = Date.now();
        meals.push(meal);
    }

    saveMeals();
    updateRecents(meal.items);

    date = new Date(meal.eaten);
    meal = null;
    mealText.value = "";
    renderPage("diary");
};

confirmButton.onclick = () => {
    const i = meal.items.findIndex(isProblem);
    if (i < 0) return saveMeal();
    const card = mealItems.querySelector(`[data-i="${i}"]`);
    card.scrollIntoView({behavior: "smooth", block: "center"});
    card.classList.add("flash");
    setTimeout(() => card.classList.remove("flash"), 1000);
};

cancelButton.onclick = () => {
    meal = null;
    renderPage("diary");
};

mealDelete.onclick = () => showModal(S.deleteMealQuestion, () => {
    meals = meals.filter((m) => m.created !== meal.created);
    saveMeals();
    meal = null;
    renderPage("diary");
});

// ==========================================================================
// 18. SEARCH (#search-sheet)
// ==========================================================================

let searchContext = {type: "meal"};
let searchTab = "all";
let cloudSearchKey = "";

const SEARCH_TABS = ["all", "product", "dish", "recipe"];
const QUICK_TABS = ["recent", "frequent", "favorites", "my"];

const openSearch = (type, options = {}) => {
    searchContext = {type, ...options};
    searchTab = options.tab || "all";
    searchInput.value = options.query || "";
    cloudSearchKey = "";
    renderSearchTabs();
    renderSearchResults();
    openSheet(searchSheet);
    setTimeout(() => searchInput.focus(), 250);
};

const openQuickPicks = () => {
    const tab = recentPicks().length
        ? "recent"
        : frequentPicks().length
            ? "frequent"
            : "favorites";
    openSearch("meal", {tab, quick: true});
};

const renderSearchTabs = () => {
    const quick = searchContext.quick;
    const tabs = quick ? QUICK_TABS : SEARCH_TABS;
    searchTabs.innerHTML = tabs
        .map((tab) => {
            const label = quick ? S[tab] : S.searchTabs[tab];
            return `<button class="tap chip ${tab === searchTab ? "selected" : ""}" data-tab="${tab}">${label}</button>`;
        })
        .join("");
};

const searchActiveFoods = () => {
    if (searchContext.quick) {
        if (searchTab === "recent") return recentPicks().map((p) => p.food);
        if (searchTab === "frequent") return frequentPicks().map((p) => p.food);
        if (searchTab === "my") return userFoods();
    }

    let dst = getActiveFoods();
    if (searchTab === "favorites") {
        dst = dst.filter((f) => favorites.includes(f.id));
    } else if (searchTab !== "all") {
        dst = dst.filter((f) => f.kind === searchTab);
    }
    if (searchContext.type === "ingredient" && dish?.editing) {
        dst = dst.filter((f) => f.id !== dish.editing.id);
    }
    return dst;
};

const searchFoods = (query) => {
    const dst = searchActiveFoods();
    if (!query.trim()) {
        if (
            searchContext.quick &&
            (searchTab === "recent" || searchTab === "frequent")
        ) {
            return dst.slice(0, 50);
        }
        return dst
            .sort((a, b) => a[lang].localeCompare(b[lang], S.locale))
            .slice(0, 50);
    }
    return rankFoods(query, dst)
        .slice(0, 50)
        .map((m) => m.food);
};

const resultHtml = (food) => {
    const favorite = favorites.includes(food.id);
    const details = foodDetails(food);
    const act = `<button class="icon-button" data-act="fav" aria-label="${S.favorites}" aria-pressed="${favorite}">
        <svg class="tool ${favorite ? "starred" : ""}"><use href="sprite.svg#star"></use></svg>
    </button>`;
    return `<div class="result" data-id="${food.id}" role="button" tabindex="0">
        <div class="col grow">
            <span class="${userAllergens(food).length ? "red" : ""}">${clean(foodName(food))}</span>
            ${details ? `<span class="small help">${details}</span>` : ""}
            <span class="small help mono">${fmt(food.nutrition.calories)} ${S.kcal}</span>
            ${healthBar(food.healthScore)}
        </div>
        ${act}
    </div>`;
};

const renderSearchResults = () => {
    const query = searchInput.value.trim();
    const dst = searchFoods(query);
    searchResults.innerHTML = dst.length
        ? dst.map(resultHtml).join("")
        : `<div class="empty">${S.nothingFound}</div>`;

    if (!query) {
        cloudSearchKey = "";
        return;
    }
    // The cloud is asked when the local foods have no confident match
    if (
        searchContext.quick ||
        (searchTab !== "all" && searchTab !== "product") ||
        isConfident(matchFood(query))
    ) return;

    const key = `${searchTab}:${query}`;
    if (cloudSearchKey === key) return;
    cloudSearchKey = key;
    fetchCloudFood(query).then((answer) => {
        if (
            searchInput.value.trim() !== query ||
            !searchSheet.classList.contains("open")
        ) return;
        if (answer && mergeCloudFood(answer.food)) renderSearchResults();
    });
};

searchInput.addEventListener(
    "input",
    debounce(() => {
        cloudSearchKey = "";
        renderSearchResults();
    }, 150),
);

searchClear.onclick = () => {
    searchInput.value = "";
    renderSearchResults();
    searchInput.focus();
};

searchTabs.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    searchTab = button.dataset.tab;
    cloudSearchKey = "";
    renderSearchTabs();
    renderSearchResults();
};

const toggleFavorite = (id) => {
    keepFoods([id]);
    favorites = favorites.includes(id)
        ? favorites.filter((x) => x !== id)
        : [...favorites, id];
    saveFavorites();
};

const pickFood = (food) => {
    const {type} = searchContext;
    closeSheet();

    if (type === "ingredient") {
        dish.ingredients.push({
            foodId: food.id,
            grams: food.servingGrams || DEFAULT_SERVING,
        });
        // A recipe contains the allergens of its ingredients
        food.allergens.forEach((a) => dish.allergens.add(a));
        renderIngredients();
        renderDishChips();
        return updateDish();
    }

    const recent = searchContext.quick && searchTab === "recent"
        ? recentPicks().find((p) => p.food.id === food.id)
        : null;
    const grams = recent?.grams || food.servingGrams || DEFAULT_SERVING;
    meal.items.push(makeItem(food, grams));

    addFoodTags(food);
    renderItems();
};

searchResults.onclick = (e) => {
    const q = e.target.closest(".result");
    if (!q) return;
    const food = findFood(+q.dataset.id);
    const act = e.target.closest("button")?.dataset.act;

    if (act === "fav") {
        toggleFavorite(food.id);
        return renderSearchResults();
    }
    pickFood(food);
};

searchResults.onkeydown = (e) => {
    const q = e.target.closest(".result");
    if (q && e.target === q && e.key === "Enter")
        pickFood(findFood(+q.dataset.id));
};

searchBack.onclick = closeSheet;
iconSearch.onclick = () => openSearch("meal");
iconStar.onclick = openQuickPicks;
iconPlus.onclick = () => openDishPage({action: {type: "add"}});

// ==========================================================================
// 19. PORTION (#portion-sheet)
// ==========================================================================

let portionIndex = null;
let portionSource = "meal";

const portionItem = () =>
    portionSource === "ingredient"
        ? dish.ingredients[portionIndex]
        : meal.items[portionIndex];

const openPortion = (i, source = "meal") => {
    portionIndex = i;
    portionSource = source;
    const item = portionItem();
    const food = findFood(item.foodId);

    portionTitle.textContent = food ? foodName(food) : item.name;
    portionGrams.value = String(item.grams);

    const exists = item.foodId != null;
    portionTitle.tabIndex = exists ? 0 : -1;
    portionCreate.classList.toggle("hidden", source === "ingredient" || exists);
    portionConfirm.classList.toggle("hidden", source !== "ingredient" && !exists);

    openSheet(portionSheet);
};

const openPortionDetails = () => {
    const food = findFood(portionItem().foodId);
    if (!food) return;

    const recipe = portionSource === "ingredient"
        ? {
            dish,
            name: dishName.value,
            serving: dishServing.value,
            yield: dishYield.value,
            microMode,
            microHidden: dishMicro.classList.contains("hidden"),
            scroll: document.querySelector("#dish-page .scroll").scrollTop,
        }
        : null;

    closeSheet();
    openDishPage({
        food,
        action: recipe
            ? {type: "ingredientView", recipe}
            : {type: "edit"},
    });
};

portionTitle.onclick = openPortionDetails;
portionTitle.onkeydown = (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    openPortionDetails();
};

maskNumber(portionGrams, MAX_GRAMS, 0);

const shiftPortion = (direction) => {
    const step = findFood(portionItem().foodId)?.servingGrams || DEFAULT_SERVING;
    portionGrams.value = String(clamp((parseNumber(portionGrams.value) || 0) + direction * step, 0, MAX_GRAMS));
};

portionMinus.onclick = () => shiftPortion(-1);
portionPlus.onclick = () => shiftPortion(1);

const savePortion = () => {
    const item = portionItem();
    item.grams = Math.max(1, parseNumber(portionGrams.value) || item.grams);
    closeSheet();
    if (portionSource === "ingredient") {
        renderIngredients();
        updateDish();
    } else {
        renderItems();
    }
};

portionConfirm.onclick = savePortion;

portionDelete.onclick = () => {
    closeSheet();
    if (portionSource === "ingredient") {
        dish.ingredients.splice(portionIndex, 1);
        renderIngredients();
        updateDish();
    } else {
        meal.items.splice(portionIndex, 1);
        renderItems();
    }
};

portionCreate.onclick = () => {
    const index = portionIndex;
    closeSheet();
    openItemCreation(index);
};

// ==========================================================================
// 20. TAG EDITOR (#tags-sheet)
// ==========================================================================

const openTagEditor = () => {
    tagActions.innerHTML = tags
        .map((tag) => `<button class="tap red">${clean(tag)}</button>`)
        .join("");
    [...tagActions.children].forEach((el, i) => (el.dataset.tag = tags[i]));
    tagInput.value = "";
    openSheet(tagsSheet);
};

const applyTagEditor = () => {
    tags = [...tagActions.children].map(q => q.dataset.tag);
    saveTags();
    closeSheet();
    renderMealTags();
};

editTagsButton.onclick = openTagEditor;
closeTags.onclick = closeSheet;
applyTags.onclick = applyTagEditor;

createTagButton.onclick = (e) => {
    e.preventDefault();
    // A tag begins with a capital letter, like the default ones: «После работы»
    const tag = capitalize(tagInput.value.trim());
    if (!tag || [...tagActions.children].some(q => q.dataset.tag === tag))
        return;

    const button = document.createElement("BUTTON");
    button.className = "tap red";
    button.textContent = tag;
    button.dataset.tag = tag;

    tagInput.value = "";
    tagInput.focus();

    tagActions.appendChild(button);
};

tagActions.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    tagInput.value = button.dataset.tag;
    button.remove();
};

// ==========================================================================
// 21. DATE PICKER/TIME (#when-picker)
// ==========================================================================

const CX = 125;
const CY = 125;
const R_OUT = 100;
const R_IN = 70;
const HAND_RADIUS = 16;

const MINUTE_LABELS = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];
const HOUR_LABELS_AM = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"];
const HOUR_LABELS_PM = ["12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"];

let add = null;
let update = null;
let whenDate = new Date();
let whenMonth = new Date();
let hour = 0;
let minute = 0;

const setDay = () => (dayButton.textContent = getDateText(whenDate));
const setHour = () => (hourButton.textContent = pad(hour));
const setMinute = () => (minuteButton.textContent = pad(minute));

const updateHand = (angle, radius) => {
    const x = CX + radius * Math.cos(angle);
    const y = CY + radius * Math.sin(angle);
    hand.style.left = `${x - HAND_RADIUS}px`;
    hand.style.top = `${y - HAND_RADIUS}px`;
    line.style.width = `${radius}px`;
    line.style.transform = `rotate(${angle}rad)`;
    white.style.clipPath = `circle(${HAND_RADIUS}px at ${x}px ${y}px)`;
};

// Hours 12–23 are on the inner circle
const minuteHand = () => updateHand((minute / 30 - 0.5) * Math.PI, R_OUT);
const hourHand = () => updateHand((hour / 6 - 0.5) * Math.PI, hour >= 12 ? R_IN : R_OUT);

const createTicks = (labels, radius) =>
    labels
        .map((label, i) => {
            const angle = (i / 6 - 0.5) * Math.PI;
            const x = 50 + radius * Math.cos(angle);
            const y = 50 + radius * Math.sin(angle);
            return `<div class="tick" style="left:${x}%;top:${y}%">${label}</div>`;
        })
        .join("");

const getMinute = (angle) => (Math.round((30 * angle) / Math.PI) + 75) % 60;
const getHour = (angle) => (Math.round((6 * angle) / Math.PI) + 15) % 12;

const clockPoint = (e) => {
    const rect = clock.getBoundingClientRect();
    return {x: e.clientX - rect.left - CX, y: e.clientY - rect.top - CY};
};

const updateMinute = (e) => {
    const {x, y} = clockPoint(e);
    const angle = Math.atan2(y, x);
    updateHand(angle, R_OUT);
    minute = getMinute(angle);
    setMinute();
};

const updateHour = (e) => {
    const {x, y} = clockPoint(e);
    const angle = Math.atan2(y, x);
    const pm = 4 * (x * x + y * y) < (R_IN + R_OUT) ** 2;
    updateHand(angle, pm ? R_IN : R_OUT);
    hour = getHour(angle) + 12 * pm;
    setHour();
};

const selectWhen = (button) =>
    [dayButton, hourButton, minuteButton].forEach((b) =>
        b.classList.toggle("selected", b === button),
    );

const toMinute = () => {
    whenCalendar.style.display = "none";
    clock.style.display = "block";
    white.innerHTML = black.innerHTML = createTicks(MINUTE_LABELS, 40);
    minuteHand();
    update = updateMinute;
    add = addMinute;
    selectWhen(minuteButton);
};

const toHour = () => {
    whenCalendar.style.display = "none";
    clock.style.display = "block";
    white.innerHTML = black.innerHTML =
        createTicks(HOUR_LABELS_AM, 40) + createTicks(HOUR_LABELS_PM, 28);
    hourHand();
    update = updateHour;
    add = addHour;
    selectWhen(hourButton);
};

const toDay = () => {
    clock.style.display = "none";
    whenCalendar.style.display = "block";
    selectWhen(dayButton);
    add = addMonth;
    update = null;
    whenMonth = new Date(whenDate);
    whenMonth.setDate(1);
    renderWhenCalendar();
};

const renderWhenCalendar = () => {
    const y = whenMonth.getFullYear();
    const m = whenMonth.getMonth();
    const first = (new Date(y, m, 1).getDay() + 6) % 7;
    const last = new Date(y, m + 1, 0).getDate();
    const todayKey = getDateKey(new Date());
    const dateKey = getDateKey(whenDate);

    const getDayType = (n) => {
        const key = getDateKey(new Date(y, m, n));
        if (key === dateKey) return "selected";
        if (key === todayKey) return "today";
        if (key > todayKey) return "future";
        return "";
    };

    let days = '<span class="empty"></span>'.repeat(first);
    for (let i = 1; i <= last; i++)
        days += `<button class="${getDayType(i)}">${i}</button>`;

    whenDays.innerHTML = days;
};

const openWhenPicker = (to) => {
    whenDate = new Date(meal.eaten);
    hour = whenDate.getHours();
    minute = whenDate.getMinutes();

    setDay();
    setHour();
    setMinute();

    to();
    openSheet(whenPicker);
};

const applyWhenPicker = () => {
    const eaten = new Date(whenDate);
    eaten.setHours(hour, minute, 0, 0);
    meal.eaten = eaten.getTime();
    meal.key = getDateKey(whenDate);
    if (!typeTouched) meal.type = autoType(meal.eaten);
    renderMealHeader();
    closeSheet();
};

const addMinute = (d) => {
    minute = (minute + 60 + d) % 60;
    minuteHand();
    setMinute();
};

const addHour = (d) => {
    hour = (hour + 24 + d) % 24;
    hourHand();
    setHour();
};

const addMonth = (d) => {
    whenMonth.setMonth(whenMonth.getMonth() + d);
    renderWhenCalendar();
};

dayButton.onclick = toDay;
hourButton.onclick = toHour;
minuteButton.onclick = toMinute;

$("when-prev").onclick = () => add(-1);
$("when-next").onclick = () => add(1);

whenDays.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    whenDate = new Date(
        whenMonth.getFullYear(),
        whenMonth.getMonth(),
        +button.textContent,
    );
    setDay();
    toHour();
};

clock.addEventListener("pointerdown", (e) => {
    hand.setPointerCapture(e.pointerId);
    update(e);
});

clock.addEventListener("pointermove", (e) => {
    if (hand.hasPointerCapture(e.pointerId)) update(e);
});

clock.addEventListener("pointerup", (e) => {
    if (!hand.hasPointerCapture(e.pointerId)) return;
    update(e);
    hand.releasePointerCapture(e.pointerId);
    if (update === updateHour) toMinute();
});

clock.addEventListener("pointercancel", (e) => {
    if (hand.hasPointerCapture(e.pointerId))
        hand.releasePointerCapture(e.pointerId);
});

closeWhen.onclick = closeSheet;
applyWhen.onclick = applyWhenPicker;

// ==========================================================================
// 22. PRODUCT / DISH / RECIPE (#dish-page)
// ==========================================================================

let dish = null;
let microMode = "amount";

// Foods created by the user have negative ids: -1, -2...
const nextFoodId = () => Math.min(0, ...foods.map((f) => f.id)) - 1;

const DISH_LIMITS = {
    calories: {max: 900, decimals: 1},
    protein: {max: 100, decimals: 1},
    fat: {max: 100, decimals: 1},
    carbs: {max: 100, decimals: 1},
    fiber: {max: 100, decimals: 1},
    sugar: {max: 100, decimals: 1},
    salt: {max: 100, decimals: 2},
    satFat: {max: 100, decimals: 1},
    transFat: {max: 100, decimals: 1},
    freeSugar: {max: 100, decimals: 1},
    water: {max: MAX_GRAMS, decimals: 1}, // a drink serving holds more than 100 g
    alcohol: {max: 100, decimals: 1},
    lactose: {max: 100, decimals: 1},
    starch: {max: 100, decimals: 1},
    cholesterol: {max: 10000, decimals: 0},
    caffeine: {max: 10000, decimals: 0},
};

const renderDishMicro = () => {
    [[dishVitamins, VITAMIN_KEYS], [dishMinerals, MINERAL_KEYS]].forEach(([container, keys]) => {
        container.innerHTML = keys.map((k) => {
            const unit = microMode === "pct" ? "%" : S[MICRO_UNITS[k]];
            // The label focuses its input on a tap on the unit too
            return `<label class="field">
            <span class="label">${clean(S[k])}</span>
            <span class="unit-field">
                <input id="dish-micro-${k}" class="input mono" type="text" inputmode="decimal">
                <span class="unit">${unit}</span>
            </span>
        </label>`;
        }).join("");
    });

    const percent = microMode === "pct";
    MICRO_KEYS.forEach((k) => {
        const input = $(`dish-micro-${k}`);
        const normal = MICRO_NORMALS[k];
        const value = dish.micro[k] || 0;
        // Two decimals: copper or manganese have hundredths of a milligram
        input.value = fmt(percent ? (value / normal) * 100 : value, 2);
        input.readOnly = dish.kind === "recipe";
        maskNumber(input, 100000, 2);
        input.addEventListener("input", () => {
            const amount = parseNumber(input.value) || 0;
            dish.micro[k] = percent ? (amount / 100) * normal : amount;
            updateDish();
        });
    });

    setSegment(dishMicroMode, microMode, "mode");
};

const showDishMicro = (show) => {
    dishMicro.classList.toggle("hidden", !show);
    toggleMicro.textContent = show ? S.hideMicro : S.showMicro;
};

// Segments, sections and lists of the form from dish
const renderDish = () => {
    // A cloud food not kept yet has nothing to delete
    dishArchive.classList.toggle("hidden", !foods.includes(dish.editing));
    setSegment(dishKind, dish.kind, "kind");
    setSegment(dishBasis, dish.basis, "basis");
    renderDishKind();
    renderIngredients();
    renderDishChips();
    updateDish();
};

// A copy (the suggestion) opens the food as a new one
const openDishPage = ({food = null, name = "", action, copy = false}) => {
    dish = {
        editing: copy ? null : food,
        // Its fields the form has not are kept on save
        base: food,
        suggestion: null,
        action,
        kind: food ? food.kind : "product",
        basis: "100",
        ingredients: food ? food.ingredients.map((i) => ({...i})) : [],
        micro: {...emptyMicro(), ...food?.micro},
        tags: new Set(food?.tags),
        allergens: new Set(food?.allergens),
    };

    dishName.value = food ? food[lang] : name;
    dishSuggestion.classList.add("hidden");
    Object.entries(dishInputs).forEach(([k, input]) => {
        input.value = food ? fmt(food.nutrition[k], DISH_LIMITS[k].decimals) : "";
    });
    dishServing.value = food ? String(food.servingGrams) : "";
    dishYield.value = food?.yieldGrams ? String(food.yieldGrams) : "";
    showDishMicro(false);
    microMode = "amount";

    renderPage("dish", false);
    renderDish();
};

const closeDishPage = (food) => {
    const action = dish.action;

    // Back to the recipe the ingredient was opened from
    if (action.type === "ingredientView") {
        const recipe = action.recipe;
        dish = recipe.dish;
        renderPage("dish", false);
        dishName.value = recipe.name;
        dishServing.value = recipe.serving;
        dishYield.value = recipe.yield;
        microMode = recipe.microMode;
        showDishMicro(!recipe.microHidden);
        renderDish();
        document.querySelector("#dish-page .scroll").scrollTop = recipe.scroll;
        return;
    }

    dish = null;
    renderPage("meal", false);

    if (food && action.type === "add") {
        meal.items.push(makeItem(food, food.servingGrams));
        addFoodTags(food);
    }
    if (food && action.type === "replace") {
        const old = meal.items[action.index];
        meal.items[action.index] = {
            ...makeItem(food, old.grams),
            fragment: old.fragment,
        };
        addFoodTags(food);
    }
    renderMeal();
};

const renderDishKind = () => {
    const recipe = dish.kind === "recipe";
    dishBasis.classList.toggle("hidden", recipe);
    dishYieldField.classList.toggle("hidden", !recipe);
    ingredientsBlock.classList.toggle("hidden", !recipe);
    Object.values(dishInputs).forEach((input) => (input.readOnly = recipe));
    renderDishMicro();
};

onSegment(dishKind, "kind", (kind) => {
    dish.kind = kind;
    renderDishKind();
    updateDish();
});

onSegment(dishBasis, "basis", (basis) => {
    dish.basis = basis;
    updateDish();
});

onSegment(dishMicroMode, "mode", (mode) => {
    microMode = mode;
    renderDishMicro();
});

// While a new food has only its name, a food of the user or the cloud like it is suggested under it
const dishHasOnlyName = () =>
    !dish.editing && dish.kind !== "recipe" && !dishServing.value && !dish.tags.size && !dish.allergens.size &&
    Object.values(dishInputs).every((input) => !input.value) && MICRO_KEYS.every((k) => !dish.micro[k]);

const suggestFood = async (name) => {
    const match = matchFood(name, userFoods());
    return isConfident(match) ? match.food : (await fetchCloudFood(name))?.food;
};

const suggestLater = debounce(async () => {
    const name = dishName.value.trim();
    if (!dish || name.length < 3 || !dishHasOnlyName()) return;
    const food = await suggestFood(name);
    if (!food || !dish || dishName.value.trim() !== name || !dishHasOnlyName()) return;
    const details = foodDetails(food);
    dish.suggestion = food;
    dishSuggestion.innerHTML = `<span>${clean(foodName(food))}</span>${details ? `<span>${details}</span>` : ""}`;
    dishSuggestion.classList.remove("hidden");
}, 500);

// Takes all the values of the suggested food; saving makes a new food
dishSuggestion.onclick = () => openDishPage({food: dish.suggestion, action: dish.action, copy: true});

dishName.addEventListener("input", () => {
    dishSuggestion.classList.add("hidden");
    updateDish();
    suggestLater();
});

Object.entries(dishInputs).forEach(([k, input]) => {
    const {max, decimals} = DISH_LIMITS[k];
    maskNumber(input, max, decimals);
    input.addEventListener("input", () => updateDish());
});

[dishServing, dishYield].forEach((input) => {
    maskNumber(input, MAX_GRAMS, 0);
    input.addEventListener("input", () => updateDish());
});

/* --- Reading and validating the form --- */

const readDish = () => {
    const name = dishName.value.trim();
    const serving = parseNumber(dishServing.value);

    if (dish.kind === "recipe") {
        const yieldGrams = parseNumber(dishYield.value);
        const recipe = computeFromIngredients(dish.ingredients, yieldGrams);
        const grams = yieldGrams || recipe.grams;
        return {
            valid: !!name && dish.ingredients.length > 0 && recipe.grams > 0,
            nutrition: recipe.nutrition,
            micro: recipe.micro,
            grams: recipe.grams,
            servingGrams: serving || grams || DEFAULT_SERVING,
            yieldGrams: grams || null,
        };
    }

    const base = dish.basis === "serving" ? serving : 100;
    const nutrition = Object.fromEntries(
        NUTRIENT_KEYS.map((k) => [
            k,
            base > 0 ? ((parseNumber(dishInputs[k].value) || 0) / base) * 100 : 0,
        ]),
    );
    return {
        valid:
            !!name &&
            base > 0 &&
            nutrition.protein + nutrition.fat + nutrition.carbs <= 100,
        nutrition,
        micro: dish.micro,
        servingGrams: serving || DEFAULT_SERVING,
        yieldGrams: null,
    };
};

const updateDish = () => {
    const dst = readDish();

    if (dish.kind === "recipe") {
        dish.micro = dst.micro;
        Object.entries(dishInputs).forEach(([k, input]) => {
            input.value = fmt(dst.nutrition[k], DISH_LIMITS[k].decimals);
        });
        ingredientsTotal.innerHTML = dish.ingredients.length > 1
            ? `<div class="small help mono">${macrosHtml(dst.nutrition, dst.grams / 100)}</div><div>${fmt(dst.grams)} ${S.g}</div>`
            : "";
        renderDishMicro();
    }
    dishServing.placeholder = String(
        dish.kind === "recipe" && dst.yieldGrams ? dst.yieldGrams : 100,
    );

    dishSave.disabled = !dst.valid;
    if (!dishHasOnlyName()) dishSuggestion.classList.add("hidden");
};

toggleMicro.onclick = () => showDishMicro(dishMicro.classList.contains("hidden"));

/* --- Ingredients --- */

const renderIngredients = () => {
    ingredientsList.innerHTML = dish.ingredients
        .map(({foodId, grams}, i) => {
            const food = findFood(foodId);
            if (!food) return "";
            return itemHtml(makeItem(food, grams), i);
        })
        .join("");
};

ingredientsList.onclick = (e) => {
    const card = e.target.closest(".card-item");
    if (card) openPortion(+card.dataset.i, "ingredient");
};

ingredientsList.onkeydown = (e) => {
    const card = e.target.closest(".card-item");
    if (card && e.target === card && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        openPortion(+card.dataset.i, "ingredient");
    }
};

addIngredient.onclick = () => openSearch("ingredient");

/* --- Tags and allergens --- */

// Tags and allergens
const renderDishChips = () => {
    renderChips(dishTags, tags, dish.tags);
    renderChips(dishAllergens, ALLERGENS, dish.allergens, allergenName);
};

bindTagChips(dishTags, () => dish.tags);
bindTagChips(dishAllergens, () => dish.allergens);
[dishTags, dishAllergens].forEach((chips) => chips.addEventListener("click", () => updateDish()));

/* --- Save --- */

dishSave.onclick = () => {
    const r = readDish();
    if (!r.valid) return;

    // Editing keeps the id, so the meals with the food change too; the base food gives the fields the form has not
    const name = dishName.value.trim();
    const food = {
        aliases: [],
        pieceGrams: null,
        sliceGrams: null,
        tspGrams: null,
        tbspGrams: null,
        cupGrams: null,
        plateGrams: null,
        packGrams: null,
        handfulGrams: null,
        density: 1,
        cooks: [],
        equipment: [],
        brand: "",
        ...dish.base,
        id: dish.editing ? dish.editing.id : nextFoodId(),
        kind: dish.kind,
        ru: name,
        en: name,
        nutrition: r.nutrition,
        micro: r.micro,
        ingredients: dish.kind === "recipe" ? dish.ingredients : [],
        yieldGrams: dish.kind === "recipe" ? r.yieldGrams : null,
        servingGrams: Math.round(r.servingGrams),
        healthScore: computeHealth(r.nutrition, r.micro),
        tags: [...dish.tags],
        allergens: [...dish.allergens],
        archived: false,
    };

    if (dish.kind === "recipe") keepFoods(dish.ingredients.map((i) => i.foodId));
    putFood(food);
    saveFoods();
    loadMeals();
    invalidate();

    closeDishPage(food);
};

dishCancel.onclick = () => closeDishPage(null);

dishArchive.onclick = () =>
    showModal(S.deleteFoodQuestion, () => {
        const i = foods.indexOf(dish.editing);
        foods[i] = {...foods[i], archived: true};
        saveFoods();
        favorites = favorites.filter((id) => id !== foods[i].id);
        saveFavorites();
        closeDishPage(null);
    });

// ==========================================================================
// 23. PROFILE
// ==========================================================================

const birthdate = {digits: "", cursor: 0};

/* --- Daily log rings --- */

const ringHtml = ({kind, value, delta, target, label, color}) => {
    let ring;
    let tick = '';

    if (Math.abs(delta) > target) {
        const d = delta > 0 ? "M 29 0 L 32 4 L 29 9" : "M 35 0 L 32 4 L 35 9";
        ring = `<circle class="fill" cx="32" cy="32" r="28" stroke="var(${color})" />`;
        tick = `<path d="${d}" stroke="var(--bg)" stroke-width="2" transform="rotate(${360 * delta / target} 32 32)"/>`;
    } else {
        const ratio = Math.abs(delta / target);
        const length = RING_LENGTH * ratio;
        const angle = 90 + (delta < 0) * 360 * ratio;
        ring = `<circle class="fill" cx="32" cy="32" r="28"
            style="stroke:var(${color});stroke-dasharray:${length} ${RING_LENGTH}"
            transform="rotate(-${angle} 32 32)"/>`
    }

    return `<button class="ring" data-kind="${kind}" aria-label="${label}">
        <svg viewBox="0 0 64 64" aria-hidden="true">
            <circle class="track" cx="32" cy="32" r="28"></circle>
            ${ring}
            ${tick}
        </svg>
        <div class="ring-value mono">${fmt(value, 1)}</div>
        <div class="small help center">${label}</div>
    </button>`;
};

const renderLogRings = () => {
    const key = getDateKey(date);
    const t = person.targets;
    const weight = getValue('weight', key);
    const prevWeight = getPrevValue('weight', key);
    const delta = prevWeight ? weight - prevWeight : 0;
    const steps = getValue('steps', key);
    const sleep = getValue('sleep', key);
    const water = getValue('water', key);

    logRings.innerHTML = [
        {
            kind: "weight",
            target: 1,
            delta,
            value: weight,
            label: S.weight,
            color: "--red",
        },
        {
            kind: "steps",
            target: t.steps,
            delta: steps,
            value: steps,
            label: S.steps,
            color: "--yellow",
        },
        {
            kind: "sleep",
            target: t.sleep,
            delta: sleep,
            value: sleep,
            label: S.sleep,
            color: "--green",
        },
        {
            kind: "water",
            target: t.water,
            delta: water,
            value: round(water / 1000, 1),
            label: S.water,
            color: "--blue",
        },
    ]
        .map(ringHtml)
        .join("");
};

const renderDayRings = () => {
    const s = sumMeals(getDateKey(date));

    if (!s) return (dayRings.innerHTML = "");
    const g = person.goals;

    dayRings.innerHTML = [
        {
            kind: "calories",
            target: g.calories,
            delta: s.calories,
            value: round(s.calories),
            label: S.calories,
            color: "--red",
        },
        {
            kind: "protein",
            target: g.protein,
            delta: s.protein,
            value: round(s.protein),
            label: S.protein,
            color: "--blue",
        },
        {
            kind: "fat",
            target: g.fat,
            delta: s.fat,
            value: round(s.fat),
            label: S.fat,
            color: "--yellow",
        },
        {
            kind: "carbs",
            target: g.carbs,
            delta: s.carbs,
            value: round(s.carbs),
            label: S.carbs,
            color: "--green",
        },
    ]
        .map(ringHtml)
        .join("");
};

logRings.onclick = (e) => {
    const ring = e.target.closest("[data-kind]");
    if (ring) openLogSheet(ring.dataset.kind);
};

const labelFor = (key) => calculatedInputs[key].closest('.field').firstElementChild;

const setManual = (key, manual) => {
    person.manual = person.manual.filter((k) => k !== key);
    if (manual) person.manual.push(key);
    labelFor(key).classList.toggle("accent", manual);
};

const renderPerson = () => {
    if (person.birthdate) {
        const s = String(person.birthdate);
        birthdate.digits = s.slice(6, 8) + s.slice(4, 6) + s.slice(0, 4);
        birthdate.cursor = birthdate.digits.length;
        birthdateInput.value = formatDate();
    } else {
        birthdate.digits = "";
        birthdate.cursor = 0;
        birthdateInput.value = "";
    }

    setSegment(sexInput, person.sex ? "male" : "female", "sex");
    activityInput.value = person.activity;
    renderActivityLevel();

    heightInput.value = fmt(person.height, 0);
    weightInput.value = fmt(person.weight, 1);

    const t = person.targets;
    targetInput.sleep.value = fmt(t.sleep, 1);
    targetInput.steps.value = String(t.steps);
    targetInput.water.value = String(t.water);
    targetInput.weight.value = fmt(t.weight, 1);

    GOAL_KEYS.forEach(k => goalInput[k].value = fmt(person.goals[k], 0));
    Object.keys(calculatedInputs).forEach((key) => labelFor(key).classList.toggle("accent", person.manual.includes(key)));
    renderChips(personAllergens, ALLERGENS, new Set(person.allergens), allergenName);
};

/* --- Save on blur --- */

const updateLogsWeight = () => {
    const key = getDateKey(Date.now());
    logs.weight = logs.weight.filter(q => q.key !== key);
    logs.weight.push({key, date: Date.now(), value: person.weight});
    write('weight', logs.weight);
}

const applyPersonForm = () => {
    person.birthdate = getBirthdate();
    person.height = parseNumber(heightInput.value) || person.height;

    const weight = parseNumber(weightInput.value);
    if (weight && weight !== person.weight) {
        person.weight = weight;
        updateLogsWeight();
    }
    TARGET_KEYS.forEach(name =>
        person.targets[name] = parseNumber(targetInput[name].value) || person.targets[name]);

    GOAL_KEYS.forEach(name =>
        person.goals[name] = parseNumber(goalInput[name].value) || person.goals[name]);

    savePerson();
    renderPerson();
};

[birthdateInput, heightInput, weightInput, ...Object.values(calculatedInputs)].forEach((input) =>
    input.addEventListener("blur", applyPersonForm),
);

Object.entries(calculatedInputs).forEach(([key, input]) => {
    input.addEventListener("input", () => setManual(key, true));
    labelFor(key).addEventListener("click", (e) => {
        if (!person.manual.includes(key)) return;
        e.preventDefault();
        setManual(key, false);
        savePerson();
        renderPerson();
    });
});

// Allergens the user reacts to: a tap toggles and saves
personAllergens.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    const a = button.dataset.tag;
    person.allergens = person.allergens.includes(a) ? person.allergens.filter((k) => k !== a) : [...person.allergens, a];
    button.classList.toggle("selected");
    savePerson();
});

// The start screen saves the profile even with the default values
startDone.onclick = () => {
    applyPersonForm();
    document.body.classList.remove("start");
    renderPage("diary");
};

onSegment(sexInput, "sex", (value) => {
    person.sex = value === "male" ? 1 : 0;
    savePerson();
    renderPerson();
});

/* --- Activity slider --- */

const ACTIVITY_LEVELS = [1.2, 1.375, 1.55, 1.725, 1.9];

const renderActivityLevel = () => {
    const i = ACTIVITY_LEVELS.reduce(
        (best, l, j) =>
            Math.abs(person.activity - l) <
            Math.abs(person.activity - ACTIVITY_LEVELS[best])
                ? j
                : best,
        0,
    );
    activityLevel.textContent = S.activityLevels[i];
    activityInput.style.setProperty("--value", `${person.activity * 100 - 100}%`);
};

activityInput.addEventListener("input", () => {
    person.activity = +activityInput.value;
    renderActivityLevel();
});

// Smooth slider: save on release, like the other fields
activityInput.addEventListener("change", () => {
    savePerson();
    renderPerson();
});

maskNumber(heightInput, 250, 0);
maskNumber(weightInput, 500, 1);
maskNumber(targetInput.sleep, 24, 1);
maskNumber(targetInput.steps, 100000, 0);
maskNumber(targetInput.water, 20000, 0);
maskNumber(targetInput.weight, 500, 1);
maskNumber(goalInput.calories, 10000, 0);
maskNumber(goalInput.protein, 1000, 1);
maskNumber(goalInput.fat, 1000, 1);
maskNumber(goalInput.carbs, 1000, 1);
maskNumber(goalInput.fiber, 200, 1);
maskNumber(goalInput.sugar, 500, 1);
maskNumber(goalInput.salt, 50, 1);
maskNumber(goalInput.satFat, 200, 1);

/* --- Birthdate --- */

const YY = new Date().getFullYear() % 100;

const formatDate = () => {
    if (!birthdate.digits) return "";
    const d =
        birthdate.digits.slice(0, 2) + (birthdate.digits.length >= 2 ? "." : "");
    const m =
        birthdate.digits.slice(2, 4) + (birthdate.digits.length >= 4 ? "." : "");
    const y = birthdate.digits.slice(4);
    return d + m + y;
};

const normalize = () => {
    if (birthdate.cursor < birthdate.digits.length)
        birthdate.digits = birthdate.digits.slice(0, birthdate.cursor);

    if (+birthdate.digits[0] > 3) birthdate.digits = "0" + birthdate.digits;

    if (birthdate.digits.length >= 2) {
        const d = +birthdate.digits.slice(0, 2);
        if (d > 31) birthdate.digits = "0" + birthdate.digits;
        else if (d === 0) birthdate.digits = "01" + birthdate.digits.slice(2);
    }

    if (birthdate.digits.length >= 3 && +birthdate.digits[2] > 1)
        birthdate.digits =
            birthdate.digits.slice(0, 2) + "0" + birthdate.digits.slice(2);

    if (birthdate.digits.length >= 4) {
        const d = birthdate.digits.slice(0, 2);
        const m = +birthdate.digits.slice(2, 4);
        if (m > 12) birthdate.digits = d + "0" + birthdate.digits.slice(2);
        else if (m === 0) birthdate.digits = d + "01" + birthdate.digits.slice(4);
    }

    if (birthdate.digits.length >= 6) {
        const y = birthdate.digits.slice(4, 6);
        if (y !== "19" && y !== "20") {
            birthdate.digits =
                birthdate.digits.slice(0, 4) + (+y <= YY ? "20" : "19") + y;
        }
    }

    birthdate.digits = birthdate.digits.slice(0, 8);
    birthdate.cursor = birthdate.digits.length;
};

const setValue = () => {
    birthdateInput.value = formatDate();
    let p = birthdate.cursor;
    if (birthdate.cursor >= 2) p++;
    if (birthdate.cursor >= 4) p++;
    p = Math.min(p, birthdateInput.value.length);
    birthdateInput.setSelectionRange(p, p);
};

const rawPosition = (p) =>
    birthdateInput.value.slice(0, p).replace(/\D/g, "").length;

birthdateInput.addEventListener("beforeinput", (e) => {
    if (e.inputType === "insertText" && e.data === ".") {
        e.preventDefault();
        if (birthdate.cursor === 1) {
            birthdate.digits = "0" + birthdate.digits;
            birthdate.cursor = 2;
            setValue();
        } else if (birthdate.cursor === 3) {
            birthdate.digits =
                birthdate.digits.slice(0, 2) + "0" + birthdate.digits.slice(2);
            birthdate.cursor = 4;
            setValue();
        }
        return;
    }

    if (e.inputType === "insertText" || e.inputType === "insertFromPaste") {
        e.preventDefault();
        const p = (e.data || "").replace(/\D/g, "");
        if (!p || birthdate.cursor >= 8) return;

        birthdate.digits =
            birthdate.digits.slice(0, birthdate.cursor) +
            p +
            birthdate.digits.slice(birthdate.cursor);
        birthdate.cursor += p.length;
        normalize();
        setValue();
        return;
    }

    if (e.inputType === "deleteContentBackward") {
        e.preventDefault();
        if (!birthdate.cursor) return;

        if (birthdate.cursor === 8 && birthdate.digits.length === 8) {
            const y = birthdate.digits.slice(4);
            if (y.slice(0, 2) !== "19" && y.slice(0, 2) !== "20") {
                birthdate.digits = birthdate.digits.slice(0, 4) + y.slice(2);
                birthdate.cursor = 6;
                setValue();
                return;
            }
        }

        birthdate.digits =
            birthdate.digits.slice(0, birthdate.cursor - 1) +
            birthdate.digits.slice(birthdate.cursor);
        birthdate.cursor--;
        normalize();
        setValue();
    }
});

birthdateInput.addEventListener("click", () => {
    birthdate.cursor = rawPosition(birthdateInput.selectionStart);
});

birthdateInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
        e.preventDefault();
        birthdate.cursor = Math.max(0, birthdate.cursor - 1);
        setValue();
    }
    if (e.key === "ArrowRight") {
        e.preventDefault();
        birthdate.cursor = Math.min(8, birthdate.cursor + 1);
        setValue();
    }
});

birthdateInput.addEventListener("paste", (e) => {
    e.preventDefault();
    const value = e.clipboardData.getData("text").trim();
    const parts = value.split(/[.\-/\s]+/);

    if (parts.length >= 3) {
        let [d, m, y] = parts;
        d = d.replace(/\D/g, "");
        m = m.replace(/\D/g, "");
        y = y.replace(/\D/g, "");

        if (d.length === 1) d = "0" + d;
        if (m.length === 1) m = "0" + m;

        if (y.length === 1) y = "200" + y;
        else if (y.length === 2) y = (+y <= YY ? "20" : "19") + y;
        else y = y.slice(0, 4);

        birthdate.digits = (d + m + y).slice(0, 8);
    } else {
        birthdate.digits = value.replace(/\D/g, "").slice(0, 8);
        normalize();
    }

    birthdate.cursor = birthdate.digits.length;
    setValue();
});

// 0 — no birthdate
const getBirthdate = () => {
    if (birthdate.digits.length !== 8) return 0;

    const d = +birthdate.digits.slice(0, 2);
    const m = +birthdate.digits.slice(2, 4);
    const y = +birthdate.digits.slice(4, 8);
    const dst = new Date(y, m - 1, d);

    if (dst.getFullYear() !== y ||
        dst.getMonth() !== m - 1 ||
        dst.getDate() !== d ||
        dst > new Date()) return 0;

    return y * 10000 + m * 100 + d;
};

/* --- Export, Import, Reset --- */

exportButton.onclick = exportData;
importButton.onclick = () => importInput.click();

importInput.onchange = async () => {
    const file = importInput.files[0];
    importInput.value = "";
    if (!file) return;
    let data = null;
    try {
        data = JSON.parse(await file.text());
    } catch {
    }
    if (!validImport(data)) return showMessage(S.importError);
    showModal(S.importQuestion, () => importData(data));
};

resetButton.onclick = () => showModal(S.resetQuestion, resetData);

/* --- Copy on the server --- */

// The key of the browser: 32 base32 characters without I, L, O, U. The first 12 are the id of the copy on
// the server; the other 20 (100 bits) are the password, which never leaves the browser
const BACKUP_ALPHABET = "0123456789abcdefghjkmnpqrstvwxyz";

const backupKeyText = (key) => key.match(/.{4}/g).join("-");

// The key with or without hyphens, in any case
const parseBackupKey = (text) => {
    const key = text.toLowerCase().replace(/[\s-]/g, "");
    return key.length === 32 && [...key].every((c) => BACKUP_ALPHABET.includes(c)) ? key : null;
};

// AES-GCM with the SHA-256 of the password
const backupCipher = async (key) => crypto.subtle.importKey(
    "raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key.slice(12))), "AES-GCM", false,
    ["encrypt", "decrypt"],
);

// base64 of a new random IV and the ciphertext: the same IV twice would reveal the data
const encryptBackup = async (key, data) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const text = new TextEncoder().encode(JSON.stringify(data));
    const cipher = await crypto.subtle.encrypt({name: "AES-GCM", iv}, await backupCipher(key), text);
    return btoa([...iv, ...new Uint8Array(cipher)].map((b) => String.fromCharCode(b)).join(""));
};

// Fails on a wrong password: AES-GCM checks the data
const decryptBackup = async (key, data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const iv = bytes.slice(0, 12);
    const text = await crypto.subtle.decrypt({name: "AES-GCM", iv}, await backupCipher(key), bytes.slice(12));
    return JSON.parse(new TextDecoder().decode(text));
};

const copyBackupKey = () => navigator.clipboard.writeText(backupKeyText(read("backupKey")));

backupButton.onclick = async () => {
    // A second tap hides the key
    if (backupBox.classList.toggle("hidden")) return;
    // One key per browser: saving again replaces the same copy
    const key = read("backupKey", "") ||
        [...crypto.getRandomValues(new Uint8Array(32))].map((b) => BACKUP_ALPHABET[b & 31]).join("");
    write("backupKey", key);
    // The key is known before any request, so the tap still allows copying it
    copyBackupKey().catch(() => {
    });
    backupKeyLine.textContent = backupKeyText(key);
    backupStatus.textContent = S.backupSaving;
    backupStatus.classList.remove("red");
    const body = JSON.stringify({id: key.slice(0, 12), data: await encryptBackup(key, appData())});
    const res = await fetch(BACKUP_API_URL, {method: "POST", body}).catch(() => null);
    backupStatus.textContent = res?.ok ? S.backupSaved : S.backupFailed;
    backupStatus.classList.toggle("red", !res?.ok);
};

// A check mark for a second instead of the icon: the key is copied
backupCopy.onclick = () => copyBackupKey().then(() => {
    const icon = backupCopy.querySelector("use");
    icon.setAttribute("href", "sprite.svg#save");
    setTimeout(() => icon.setAttribute("href", "sprite.svg#copy"), 1000);
}, () => {
});

const restoreBackup = async (text) => {
    const key = parseBackupKey(text);
    if (!key) return showMessage(S.backupWrongKey);
    const res = await fetch(`${BACKUP_API_URL}?id=${key.slice(0, 12)}`).catch(() => null);
    if (!res?.ok) return showMessage(res?.status === 404 ? S.backupNotFound : S.backupFailed);
    const data = await res.json().then((r) => decryptBackup(key, r.data)).catch(() => null);
    if (!data) return showMessage(S.backupWrongKey);
    if (!validImport(data)) return showMessage(S.importError);
    showModal(S.restoreQuestion, () => importData(data));
};

// The opened field is ready for the key
restoreButton.onclick = () => {
    if (!restoreBox.classList.toggle("hidden")) restoreKey.focus();
};
restoreApply.onclick = () => restoreBackup(restoreKey.value);

// Without the permission the browser may clear the data when space runs low
const renderStorageStatus = async () => {
    storageStatus.textContent = (await navigator.storage?.persisted()) ? S.storageProtected : S.storageUnprotected;
};

// ==========================================================================
// 24. STATISTICS: PERIOD AND BUCKETS
// ==========================================================================

let period = WEEK;
let currentDate = new Date();
let sourceKey = "calories";
let tagKey = "calories";

const getRange = (d, p) => {
    d = startOfDay(d);
    if (p === DAY) return [d, addDays(d, 1)];
    if (p === WEEK) {
        const start = getMonday(d);
        return [start, addDays(start, 7)];
    }
    const start = getMonday(new Date(d.getFullYear(), d.getMonth(), 1));
    const end = addDays(
        getMonday(new Date(d.getFullYear(), d.getMonth() + 1, 0)),
        7,
    );
    return [start, end];
};

const getBuckets = (start, end, p) => {
    const buckets = [];
    if (p === DAY) {
        for (let h = 0; h < 24; h += 6) {
            const s = new Date(start);
            s.setHours(h);
            const e = new Date(start);
            e.setHours(h + 6);
            buckets.push({
                label: String(h),
                title: `${pad(h)}:00–${pad(h + 6)}:00`,
                start: s,
                end: e,
            });
        }
    } else if (p === WEEK) {
        for (let i = 0; i < 7; i++) {
            const d = addDays(start, i);
            buckets.push({
                label: S.wds[i],
                title: `${S.wds[i]}, ${getDateText(d)}`,
                start: d,
                end: addDays(start, i + 1),
            });
        }
    } else {
        for (let s = new Date(start); s < end; s = addDays(s, 7)) {
            buckets.push({
                label: String(s.getDate()),
                title: `${getDateText(s)} — ${getDateText(addDays(s, 6))}`,
                start: new Date(s),
                end: addDays(s, 7),
            });
        }
    }
    return buckets;
};

const renderRange = () => {
    const [start, end] = getRange(currentDate, period);
    if (period === DAY) rangeLabel.textContent = getDateText(start);
    else if (period === WEEK) {
        rangeLabel.innerHTML = `<span>${getDateText(start)}</span><span>—</span><span>${getDateText(addDays(end, -1))}</span>`;
    } else
        rangeLabel.textContent = `${S.months[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
};

const shiftRange = (direction) => {
    if (period === DAY) currentDate = addDays(currentDate, direction);
    else if (period === WEEK) currentDate = addDays(currentDate, direction * 7);
    else {
        currentDate = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth() + direction,
            1,
        );
    }
    renderRange();
};

/* --- Aggregation --- */

const sum = (values) => values.reduce((a, v) => a + v, 0);

// Average of the known values, null without them
const average = (values) => {
    const list = values.filter((v) => v != null);
    return list.length ? sum(list) / list.length : null;
};

// Bucket days that have already passed
const pastDays = (start, end) => {
    const days = [];
    const limit = startOfDay(new Date());
    for (let d = startOfDay(start); d < end && d <= limit; d = addDays(d, 1)) {
        days.push(d);
    }
    return days;
};

// Goal nutrients, health score, meal count and calories by meal type of a list of meals
const daySummaryOf = (list) => {
    const s = sumItems(list.flatMap((m) => m.items));
    const typeCalories = (t) => sumItems(list.filter((m) => m.type === t).flatMap((m) => m.items))?.calories || 0;
    return {
        ...Object.fromEntries(GOAL_KEYS.map((k) => [k, s[k]])),
        health: s.healthScore,
        count: list.length,
        ...Object.fromEntries(MEAL_TYPES.map((t) => [t, typeCalories(t)])),
    };
};

const SUMMARY_KEYS = [...GOAL_KEYS, "health", "count", ...MEAL_TYPES];

const averageSummaries = (list) => list.length
    ? Object.fromEntries(SUMMARY_KEYS.map((k) => [k, average(list.map((x) => x[k]))]))
    : null;

// Day/Week/Month at day level: the average day that has entries
const aggregateDays = (b) =>
    averageSummaries(
        pastDays(b.start, b.end)
            .map((d) => getMeals(getDateKey(d)))
            .filter((list) => list.length)
            .map(daySummaryOf),
    );

const aggregate = (b) => {
    if (b.start > new Date()) return null;
    if (period !== DAY) return aggregateDays(b);
    const list = meals.filter((m) => m.eaten >= b.start && m.eaten < b.end);
    return list.length ? daySummaryOf(list) : null;
};

const cumulative = (values, buckets) => {
    let acc = 0;
    return values.map((v, i) => {
        if (buckets[i].start > new Date()) return null;
        acc += v || 0;
        return acc;
    });
};

const inNorm = (key) => {
    if (!getMeals(key).length) return false;
    const ratio = sumMeals(key).calories / person.goals.calories;
    return ratio >= 0.8 && ratio <= 1.1;
};

const getNormStreak = () => {
    let days = 0;
    let d = addDays(today, -1);
    while (inNorm(getDateKey(d))) {
        days++;
        d = addDays(d, -1);
    }
    return days;
};

// ==========================================================================
// 25. STATISTICS: UNIVERSAL RENDERERS (SVG)
// ==========================================================================

const CHART_HEIGHT = 200;
const BAR_HEIGHT = 140;
const PAD = {l: 40, r: 10, t: 12, b: 24};
// Tooltips by chart id, one per hit area: {title, rows: [{label, value, color}]}
const chartTips = new Map();

// A chart without data is not shown; renderStats shows all charts again first
const hideChart = (id) => $(id).closest(".card").classList.add("hidden");

const niceStep = (range) => {
    let step = range / 4;
    const p = 10 ** Math.floor(Math.log10(step || 1));
    return [1, 2, 2.5, 5, 10].find(k => k * p >= step) * p;
};

const scaleY = (min, max) => {
    const step = niceStep(max - min);
    const lo = Math.floor(min / step) * step;
    const hi = Math.max(lo + step, Math.ceil(max / step) * step);
    const ticks = [];
    for (let i = lo; i <= hi + step / 2; i += step) {
        ticks.push(i);
    }
    return {lo, hi, ticks};
};

// Fractional steps (0.5, 2.5) get one decimal, otherwise the labels repeat
const tickFormat = (ticks) => {
    const max = Math.max(...ticks.map(Math.abs));
    const step = ticks[1] - ticks[0];
    if (max >= 10000) return i => `${fmt(i / 1000, Number.isInteger(step / 1000) ? 0 : 1)}k`;
    return i => fmt(i, Number.isInteger(step) ? 0 : 1);
};

const chartWidth = (q) => Math.max(260, q.clientWidth || 320);

// Plot area and scales: a slot per bucket, x is the middle of the slot
const chartFrame = (id, height, buckets, scale) => {
    const q = $(id);
    const w = chartWidth(q);
    const plot = {x0: PAD.l, x1: w - PAD.r, y0: height - PAD.b, y1: PAD.t};
    const slot = (plot.x1 - plot.x0) / buckets.length;
    return {
        id, q, w, h: height, plot, scale, buckets, slot,
        x: (i) => plot.x0 + slot * (i + 0.5),
        y: (v) => plot.y0 - ((v - scale.lo) / (scale.hi - scale.lo)) * (plot.y0 - plot.y1),
    };
};

const svg = (w, h, body) =>
    `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">${body}</svg>`;

// Grid with value ticks, the marks, bucket labels and a hit area per bucket for the tooltip
const chartSvg = ({id, w, h, plot: {x0, x1, y0, y1}, scale: {ticks}, buckets, slot, x, y}, marks) => {
    const format = tickFormat(ticks);
    const grid = ticks.map((v) => `
        <line class="grid" x1="${x0}" x2="${x1}" y1="${y(v)}" y2="${y(v)}"></line>
        <text class="tick" x="${x0 - 6}" y="${y(v) + 4}" text-anchor="end">${format(v)}</text>`);
    const labels = buckets.map((b, i) =>
        `<text class="tick" x="${x(i)}" y="${y0 + 16}" text-anchor="middle">${clean(b.label)}</text>`);
    const hits = buckets.map((_, i) =>
        `<rect class="hit" data-tip="${id}:${i}" x="${x(i) - slot / 2}" y="${y1}" width="${slot}" height="${y0 - y1}"></rect>`);
    return svg(w, h, grid.join("") + marks + labels.join("") + hits.join(""));
};

const legendHtml = (items) => `<div class="legend">${items.map(({label, color, kind}) =>
    `<span class="legend-item"><i class="key ${kind}" style="--color:var(${color})"></i>${label}</span>`).join("")}</div>`;

// Dashed level of a norm or goal
const normalLine = ({x0, x1}, y, value) => value == null
    ? ""
    : `<line class="normal" x1="${x0}" x2="${x1}" y1="${y(value)}" y2="${y(value)}"></line>`;

// Tooltip per bucket: the values of the series, then the normal
const seriesTips = (buckets, series, normal, format) => buckets.map((b, i) => ({
    title: b.title,
    rows: [
        ...series
            .filter((s) => s.values[i] != null)
            .map((s) => ({label: s.label, value: format(s.values[i]), color: s.color})),
        ...(normal.value == null ? [] : [{
            label: normal.label || S.norm,
            value: format(normal.value),
            color: "--line"
        }]),
    ],
}));

// A bar with rounded top corners
const barPath = (x, y, w, h) => {
    const r = Math.min(4, h, w / 2);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
};

// Smooth curve through the points that never overshoots them (monotone cubic)
const smoothPath = (points) => {
    const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
    const tangents = points.map((_, i) => {
        const a = slopes[i ? i - 1 : 0];
        const b = i < slopes.length ? slopes[i] : a;
        return a * b <= 0 ? 0 : Math.sign(a) * Math.min(2 * Math.abs(a), 2 * Math.abs(b), Math.abs(a + b) / 2);
    });
    return points
        .map(([x, y], i) => {
            if (!i) return `M${x},${y}`;
            const [px, py] = points[i - 1];
            const h = (x - px) / 3;
            return `C${px + h},${py + tangents[i - 1] * h} ${x - h},${y - tangents[i] * h} ${x},${y}`;
        })
        .join("");
};

// Indexes of the values split into unbroken runs
const valueRuns = (values) => {
    const runs = [];
    values.forEach((v, i) => {
        if (v == null) return;
        if (values[i - 1] == null) runs.push([]);
        runs.at(-1).push(i);
    });
    return runs;
};

// A line series {values, color, label} with options: thin; fill: a gradient under the line
// from this opacity down to 0; points: dots instead of the line; stems: values a thin line
// from each dot goes to
const seriesHtml = ({id, plot, x, y}, s, j) => {
    const color = `var(${s.color})`;
    const runs = valueRuns(s.values);
    const curves = runs.map((run) => smoothPath(run.map((i) => [x(i), y(s.values[i])])));
    const fill = `${id}-fill${j}`;
    const area = s.fill
        ? `<linearGradient id="${fill}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style="stop-color:${color};stop-opacity:${s.fill}"></stop>
            <stop offset="1" style="stop-color:${color};stop-opacity:0"></stop>
        </linearGradient>
        <path d="${runs.map((run, k) => `${curves[k]}L${x(run.at(-1))},${plot.y0}L${x(run[0])},${plot.y0}Z`).join("")}" style="fill:url(#${fill})"></path>`
        : "";
    const line = s.points
        ? ""
        : `<path class="series ${s.thin ? "thin" : ""}" d="${curves.join("")}" style="stroke:${color}"></path>`;
    // A lone value has no line, so it is a dot (too small on a thin line)
    const dots = s.points ? runs.flat() : s.thin ? [] : runs.filter((run) => run.length === 1).flat();
    const radius = s.points ? 3.5 : 4;
    return area + line + dots.map((i) => {
        const cy = y(s.values[i]);
        // The stem starts at the edge of the dot, so a dot on the line has none
        const gap = s.stems ? y(s.stems[i]) - cy : 0;
        const stem = Math.abs(gap) > radius
            ? `<line class="stem" x1="${x(i)}" y1="${cy + Math.sign(gap) * radius}" x2="${x(i)}" y2="${cy + gap}" style="stroke:${color}"></line>`
            : "";
        return `${stem}<circle class="dot" cx="${x(i)}" cy="${cy}" r="${radius}" style="--color:${color}"></circle>`;
    }).join("");
};

// Lines; normal = {value, label}: a dashed level; auto: the scale fits the values
// instead of starting at 0
const renderLine = (id, buckets, series, {normal = {}, unit = "", decimals = 0, auto = false} = {}) => {
    const values = series.flatMap((s) => s.values).filter((v) => v != null);
    if (!values.length) return hideChart(id);

    const lo = auto ? Math.min(...values) : 0;
    const hi = Math.max(...values, normal.value || 0);
    const margin = Math.max(0.5, (hi - lo) * 0.2);
    const scale = auto ? scaleY(lo - margin, hi + margin) : scaleY(0, hi * 1.08 || 1);
    const chart = chartFrame(id, CHART_HEIGHT, buckets, scale);
    const {q, plot, y} = chart;
    const format = (v) => `${fmt(v, decimals)} ${unit}`;
    chartTips.set(id, seriesTips(buckets, series, normal, format));

    // A single series is named by the chart title, so it has no legend; the normal line
    // is in the tooltip only
    q.innerHTML =
        chartSvg(chart, normalLine(plot, y, normal.value) + series.map((s, j) => seriesHtml(chart, s, j)).join("")) +
        (series.length === 1
            ? ""
            : legendHtml(series.map((s) => ({label: s.label, color: s.color, kind: s.points ? "dot" : "line"}))));
};

// Bars stacked from data[i][key]; only the top segment of a bar is rounded. max: the top
// of the scale; goal = {lines, text}: dashed goal levels and a tooltip row
const renderStackedBars = (id, buckets, data, keys, colors, labels, {unit = "", max, goal} = {}) => {
    const totals = data.map((row) => (row ? sum(keys.map((k) => row[k] || 0)) : 0));
    if (!totals.some((v) => v > 0)) return hideChart(id);

    const chart = chartFrame(id, CHART_HEIGHT, buckets, scaleY(0, max || Math.max(...totals) * 1.08));
    const {q, plot, x, y, slot} = chart;
    const bw = Math.min(24, slot * 0.6);
    const bars = data.map((row, i) => {
        if (!row) return "";
        const parts = keys.filter((k) => row[k] > 0);
        const x0 = x(i) - bw / 2;
        let total = 0;
        return parts.map((k) => {
            const top = y(total + row[k]);
            const h = y(total) - top;
            total += row[k];
            const d = k === parts.at(-1) ? barPath(x0, top, bw, h) : `M${x0},${top}h${bw}v${h}h${-bw}Z`;
            return `<path d="${d}" style="fill:var(${colors[k]})"></path>`;
        }).join("");
    }).join("");

    chartTips.set(id, buckets.map((b, i) => ({
        title: b.title,
        rows: [
            ...keys.map((k) => ({
                label: labels[k],
                value: data[i] ? `${fmt(data[i][k])} ${unit}` : "—",
                color: colors[k]
            })),
            ...(goal ? [{label: S.target, value: goal.text, color: "--line"}] : []),
        ],
    })));

    const goalLines = goal ? goal.lines.map((v) => normalLine(plot, y, v)).join("") : "";
    q.innerHTML = chartSvg(chart, bars + goalLines) +
        legendHtml(keys.map((k) => ({label: labels[k], color: colors[k], kind: "rect"})));
};

// Bars of one series {values, color, label}; the chart title names it, so no legend
const renderVBars = (id, buckets, series, {normal = {}, unit = "", decimals = 0} = {}) => {
    const values = series.values.filter((v) => v);
    if (!values.length) return hideChart(id);

    const chart = chartFrame(id, BAR_HEIGHT, buckets, scaleY(0, Math.max(...values, normal.value || 0) * 1.08));
    const {q, plot, x, y, slot} = chart;
    const bw = Math.min(24, slot * 0.6);
    const bars = series.values.map((v, i) => v
        ? `<path d="${barPath(x(i) - bw / 2, y(v), bw, y(0) - y(v))}" style="fill:var(${series.color})"></path>`
        : "");
    const format = (v) => `${fmt(v, decimals)} ${unit}`;
    chartTips.set(id, seriesTips(buckets, [series], normal, format));

    q.innerHTML = chartSvg(chart, bars.join("") + normalLine(plot, y, normal.value));
};

// Calories by weekday and hour: square cells with a 2px gutter
const renderHeatmap = (id, matrix, max) => {
    if (!max) return hideChart(id);
    const q = $(id);
    const w = chartWidth(q);
    const left = 16;
    const cell = (w - left - 4) / 24;
    const size = cell - 2;
    const h = 7 * (size + 2) + 20;

    const cells = matrix.map((row, d) => row.map((v, hr) =>
        // Even a small meal stands out from the barely visible empty cells
        `<rect class="cell ${v ? "" : "zero"}" x="${left + hr * cell}" y="${d * (size + 2)}" width="${size}" height="${size}" rx="4"
            style="${v ? `fill:var(--accent);fill-opacity:${Math.max(0.2, v / max)}` : ""}" data-tip="${id}:${d * 24 + hr}"></rect>`,
    ).join("")).join("");
    const rows = [...S.Ws].map((letter, d) =>
        `<text class="tick" x="${left - 6}" y="${d * (size + 2) + size / 2}" dominant-baseline="middle" text-anchor="end">${letter}</text>`,
    ).join("");
    const cols = [0, 3, 6, 9, 12, 15, 18, 21].map((hr) =>
        `<text class="tick" x="${left + hr * cell}" y="${h - 4}" text-anchor="start">${hr}</text>`,
    ).join("");

    chartTips.set(id, matrix.flatMap((row, d) => row.map((v, hr) => ({
        title: `${S.wds[d]} ${pad(hr)}:00`,
        rows: [{label: S.calories, value: `${fmt(v)} ${S.kcal}`, color: "--accent"}],
    }))));

    q.innerHTML = svg(w, h, cells + rows + cols);
};

/* --- Tip --- */

const showTip = (target, x, y) => {
    const [id, i] = target.dataset.tip.split(":");
    const {title, rows} = chartTips.get(id)[i];
    hideTip();
    chartTip.innerHTML = `<div class="tip-title">${title}</div>` + rows.map((r) =>
        `<div class="tip-row"><i style="--color:var(${r.color})"></i><b>${r.value}</b><span>${r.label}</span></div>`,
    ).join("");
    chartTip.hidden = false;
    const rect = chartTip.getBoundingClientRect();
    chartTip.style.left = `${Math.min(window.innerWidth - rect.width - 8, Math.max(8, x - rect.width / 2))}px`;
    chartTip.style.top = `${Math.max(8, y - rect.height - 16)}px`;
    target.classList.add("hovered");
};

const hideTip = () => {
    chartTip.hidden = true;
    document.querySelectorAll(".hovered").forEach((el) => el.classList.remove("hovered"));
};

pages.stats.addEventListener("pointerover", (e) => {
    const target = e.target.closest("[data-tip]");
    if (target) showTip(target, e.clientX, e.clientY);
});
pages.stats.addEventListener("pointerout", (e) => {
    if (e.target.closest("[data-tip]") && e.pointerType === "mouse") hideTip();
});
pages.stats.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("[data-tip]")) hideTip();
});
window.addEventListener("scroll", hideTip, {passive: true});

// ==========================================================================
// 26. STATISTICS: 13 CHARTS
// ==========================================================================

const setChartValue = (id, html) => {
    $(id).closest(".card").querySelector(".value").innerHTML = html;
};

// Summary next to a chart title, «Б 18   Ж 38   У 44 %»: the groups apart, no line break inside one,
// the unit after the last
const statsHtml = (groups, unit) => {
    const parts = groups.map(([label, value]) => `${label}\u00a0${fmt(value)}`);
    parts.push(`${parts.pop()}\u00a0${unit}`);
    return spacedHtml(parts);
};

const setDayAverage = (id, value, unit, decimals = 0) => {
    setChartValue(
        id,
        value == null ? "" : `${fmt(value, decimals)} ${unit} / ${S.dayShort}`,
    );
};

const dayCalories = (d) => {
    const key = getDateKey(d);
    return getMeals(key).length ? sumMeals(key).calories : null;
};

const averageLog = (kind, bucket) =>
    average(
        pastDays(bucket.start, bucket.end).map(
            (d) => logs[kind].find((e) => e.key === getDateKey(d))?.value,
        ),
    );

// Shares of protein, fat and carbs in their energy, %
const macroShares = (s) => {
    const kcal = Object.entries(KCAL_PER_GRAM).map(([k, f]) => [k, s[k] * f]);
    const total = sum(kcal.map(([, v]) => v));
    return total ? Object.fromEntries(kcal.map(([k, v]) => [k, (v / total) * 100])) : null;
};

// Smoothed weight: an exponential moving average that evens out day-to-day water swings.
// A weigh-in after a gap of n days moves the trend by 1 − 0.8ⁿ of the difference (20% a day: a week shows 79%
// of a real change, a 1.5 kg water swing moves it by 0.3 kg).
const weightTrends = () => {
    let trend = null;
    let prev = null;
    return [...logs.weight]
        .sort((a, b) => a.key - b.key)
        .map(({key, value}) => {
            const date = getKeyDate(key);
            trend = prev
                ? trend + (1 - 0.8 ** Math.round((date - prev) / 864e5)) * (value - trend)
                : value;
            prev = date;
            return {key, trend};
        });
};

// Foods that gave the most of nutrient k, largest first
const topSources = (items, k) => {
    const sources = new Map();
    for (const {foodId, name, nutrition, grams} of items) {
        const source = sources.get(foodId) || {name: findFood(foodId)?.[lang] || name, amount: 0};
        source.amount += ((nutrition[k] || 0) * grams) / 100;
        sources.set(foodId, source);
    }
    return [...sources.values()]
        .filter((s) => s.amount > 0)
        .sort((a, b) => b.amount - a.amount);
};

// Meals count, calories per meal and health score of a group of meals
const mealGroup = (list) => {
    const s = sumItems(list.flatMap((m) => m.items));
    return {count: list.length, calories: s.calories / list.length, health: s.healthScore};
};

const MACRO_COLORS = {protein: "--blue", fat: "--yellow", carbs: "--green"};
const MEAL_COLORS = {
    [SNACK]: "--red",
    [BREAKFAST]: "--blue",
    [LUNCH]: "--green",
    [DINNER]: "--yellow",
};
const NUTRIENT_CHARTS = ["fiber", "sugar", "salt", "satFat"];
const NUTRIENT_COLORS = {
    fiber: "--green",
    sugar: "--red",
    salt: "--blue",
    satFat: "--yellow",
};
const DAILY_CHARTS = ["water-chart", "weight-chart", "sleep-chart", "steps-chart"];

// Water, sleep, steps and weight: daily logs, so not for a single day
const renderLogCharts = (buckets) => {
    // Bars of the average day against the target
    const logBars = (kind, color, unit, decimals = 0) => {
        const values = buckets.map((b) => averageLog(kind, b));
        renderVBars(`${kind}-chart`, buckets, {values, color, label: S[kind]}, {
            normal: {value: person.targets[kind]}, unit, decimals,
        });
        setDayAverage(`${kind}-chart`, average(values), unit, decimals);
    };
    logBars("water", "--blue", S.ml);
    logBars("sleep", "--green", S.h, 1);
    logBars("steps", "--yellow", S.st);

    /* Weight: real weigh-ins, the smoothed trend and the forecast from calories */
    const weighIns = buckets.map((b) => averageLog("weight", b));
    const trends = weightTrends();
    const lastWeighIn = trends.length ? trends.at(-1).key : 0;
    const lastDayKey = (b) => getDateKey(addDays(b.end, -1));
    // The trend runs from the first weigh-in to the last one, not beyond
    const trend = buckets.map((b) => {
        const key = Math.min(lastDayKey(b), lastWeighIn);
        const t = trends.findLast((w) => w.key <= key);
        return t && key >= getDateKey(b.start) ? t.trend : null;
    });
    // Weight if the whole energy balance went into body mass: 7700 kcal ≈ 1 kg.
    // Starts from the trend; days without records count as maintenance.
    const from = trend.findIndex((v) => v != null);
    const fromDate = from < 0 ? null : addDays(getKeyDate(Math.min(lastDayKey(buckets[from]), lastWeighIn)), 1);
    const maintenance = getGoals(person).calories;
    const forecast = buckets.map((b, i) => {
        if (from < 0 || i < from || b.start > new Date()) return null;
        const balance = pastDays(fromDate, b.end)
            .map(dayCalories)
            .filter((v) => v != null)
            .reduce((a, v) => a + v - maintenance, 0);
        return trend[from] + balance / 7700;
    });
    renderLine("weight-chart", buckets, [
        {values: weighIns, color: "--red", label: S.weighIns, points: true, stems: trend},
        {values: trend, color: "--red", label: S.trend, thin: true, fill: 0.12},
        {values: forecast, color: "--help", label: S.forecast, thin: true},
    ], {unit: S.kg, decimals: 1, auto: true});
    // Change over the period, as on the scales: the last weigh-in in it minus the weight at its start, that is
    // the last weigh-in before it or, without one, the first weigh-in in it
    const startKey = getDateKey(buckets[0].start);
    const endKey = lastDayKey(buckets.at(-1));
    const weights = [...logs.weight].sort((a, b) => a.key - b.key);
    const before = weights.filter((w) => w.key < startKey);
    const during = weights.filter((w) => w.key >= startKey && w.key <= endKey);
    const first = before.at(-1) || during[0];
    const last = during.at(-1);
    const change = last && last !== first ? last.value - first.value : null;
    setChartValue("weight-chart", change == null ? "" : `${change > 0 ? "+" : ""}${fmt(change, 1)} ${S.kg}`);
};

const renderStats = () => {
    hideTip();
    const [start, end] = getRange(currentDate, period);
    const buckets = getBuckets(start, end, period);
    const sums = buckets.map(aggregate);
    const days = pastDays(start, end);
    const logged = days.filter((d) => getMeals(getDateKey(d)).length);
    const loggedSums = logged.map((d) => sumMeals(getDateKey(d)));
    const rangeMeals = meals.filter(
        (m) => m.eaten >= start && m.eaten < end && m.eaten <= Date.now(),
    );
    const rangeItems = rangeMeals.flatMap((m) => m.items);
    const field = (k) => sums.map((s) => s?.[k]);
    pages.stats.querySelectorAll(".card").forEach((card) => card.classList.remove("hidden"));

    /* Calories */
    const calories =
        period === DAY ? cumulative(field("calories"), buckets) : field("calories");
    const weekAverage = (b) =>
        b.start > new Date()
            ? null
            : average(pastDays(addDays(b.start, -6), b.end).map(dayCalories));
    const series = [
        {values: calories, color: "--red", label: S.consumed, fill: 0.25},
        ...(period === WEEK
            ? [{values: buckets.map(weekAverage), color: "--green", label: S.sevenDaysAverage, thin: true}]
            : []),
    ];
    // Without meals the running total of a day is still a line of zeros
    if (!logged.length) hideChart("calories-chart");
    else renderLine("calories-chart", buckets, series, {
        normal: {value: person.goals.calories, label: S.target}, unit: S.kcal,
    });
    setDayAverage("calories-chart", average(loggedSums.map((s) => s.calories)), S.kcal);

    /* Macros: shares of energy against the goal ratio */
    const macroKeys = Object.keys(KCAL_PER_GRAM);
    const sharesHtml = (shares) => statsHtml(macroKeys.map((k) => [S[k][0], shares[k]]), "%");
    const goalShares = macroShares(person.goals);
    renderStackedBars("macros-chart", buckets, sums.map((s) => s && macroShares(s)), macroKeys, MACRO_COLORS, S, {
        unit: "%", max: 100,
        goal: {lines: [goalShares.protein, goalShares.protein + goalShares.fat], text: sharesHtml(goalShares)},
    });
    const averageShares = Object.fromEntries(
        macroKeys.map((k) => [k, average(loggedSums.map((s) => macroShares(s)?.[k]))]),
    );
    setChartValue("macros-chart", logged.length ? sharesHtml(averageShares) : "");

    /* Top sources of the chosen nutrient */
    const sources = topSources(rangeItems, sourceKey);
    const sourceUnit = sourceKey === "calories" ? S.kcal : S.g;
    const sourceDecimals = sourceKey === "calories" ? 0 : 1;
    const sourceTotal = sum(sources.map((s) => s.amount));
    // Shares that round to 0% are noise
    const topList = sources.filter((s) => (s.amount / sourceTotal) * 100 >= 0.5).slice(0, 7);
    // The card stays for a nutrient without sources: it holds the nutrient switch
    if (!rangeItems.length) hideChart("sources-chart");
    else {
        $("sources-chart").innerHTML = `<div class="h-list">${hBarsHtml(
            topList.map((s) => ({
                label: `<span class="small help">${spacedHtml([clean(s.name), `${fmt(s.amount, sourceDecimals)} ${sourceUnit}`])}</span>`,
                count: s.amount,
                total: topList[0].amount,
                text: `${fmt((s.amount / sourceTotal) * 100)}%`,
                color: "var(--accent)",
            })),
        )}</div>`;
    }
    setDayAverage(
        "sources-chart",
        logged.length ? sourceTotal / logged.length : null,
        sourceUnit,
        sourceDecimals,
    );

    /* Calories by meal */
    renderStackedBars("meal-type-chart", buckets, sums, MEAL_TYPES, MEAL_COLORS, S.mealTypes, {unit: S.kcal});
    const mealCalories = Object.fromEntries(MEAL_TYPES.map((type) => [type, 0]));
    rangeMeals.forEach((meal) => {
        mealCalories[meal.type] += sumItems(meal.items)?.calories || 0;
    });
    const totalMealCalories = sum(Object.values(mealCalories));
    const mealShares = MEAL_TYPES
        .filter((type) => mealCalories[type] > 0)
        .map((type) => [S.mealTypes[type][0], (mealCalories[type] / totalMealCalories) * 100]);
    setChartValue("meal-type-chart", totalMealCalories ? statsHtml(mealShares, "%") : "");

    /* Tags: calories per meal, health score or meal count, all meals first for comparison */
    const tagged = [...new Set(rangeMeals.flatMap((m) => m.tags))];
    if (!tagged.length) hideChart("tags-chart");
    else {
        const groups = [
            {label: S.allMeals, ...mealGroup(rangeMeals)},
            ...tagged
                .map((tag) => ({
                    label: clean(tag),
                    ...mealGroup(rangeMeals.filter((m) => m.tags.includes(tag))),
                }))
                .sort((a, b) => b[tagKey] - a[tagKey]),
        ];
        const tagText = {
            calories: (g) => `${fmt(g.calories)} ${S.kcal}`,
            health: (g) => fmt(g.health),
            count: (g) => S.mealCount(g.count),
        };
        $("tags-chart").innerHTML = `<div class="h-list">${hBarsHtml(
            groups.map((g) => ({
                label: g.label,
                count: g[tagKey],
                total: tagKey === "health" ? 100 : Math.max(...groups.map((x) => x[tagKey])),
                text: tagText[tagKey](g),
                color: "var(--accent)",
            })),
        )}</div>`;
    }

    /* Health score */
    const averageHealth = sumItems(rangeItems)?.healthScore;
    renderLine("health-chart", buckets, [
        {values: field("health"), color: "--green", label: S.healthScore, fill: 0.25},
    ], {normal: {value: averageHealth, label: S.average}});
    setChartValue("health-chart", averageHealth == null ? "" : `${fmt(averageHealth)} %`);

    /* Nutrients, % of the goal */
    const nutrientSeries = NUTRIENT_CHARTS.map((k) => ({
        values: field(k).map((v) => (v == null ? null : (v / person.goals[k]) * 100)),
        color: NUTRIENT_COLORS[k],
        label: S[k],
    }));
    renderLine("nutrient-chart", buckets, nutrientSeries, {normal: {value: 100}, unit: "%"});
    const nutrientStats = nutrientSeries
        .map((nutrient) => [nutrient.label[0], average(nutrient.values)])
        .filter(([, avg]) => avg != null);
    setChartValue("nutrient-chart", nutrientStats.length ? statsHtml(nutrientStats, "%") : "");

    /* Daily logs are not shown for a single day, the rhythm needs a month */
    if (period === DAY) DAILY_CHARTS.forEach(hideChart);
    else renderLogCharts(buckets);

    if (period !== MONTH) hideChart("hour-heatmap");
    else {
        const matrix = Array.from({length: 7}, () => Array(24).fill(0));
        rangeMeals.forEach((m) => {
            const d = new Date(m.eaten);
            matrix[getWeekday(d)][d.getHours()] += sumItems(m.items).calories;
        });
        renderHeatmap("hour-heatmap", matrix, Math.max(...matrix.flat()));
    }

    /* Micronutrients */
    if (!logged.length) hideChart("micro-chart");
    else {
        const micro = Object.fromEntries(
            MICRO_KEYS.map((k) => [k, average(loggedSums.map((s) => s.micro[k]))]),
        );
        const sorted = microEntries(micro).sort((a, b) => b.value - a.value);
        // Foods created by the user usually have no micronutrients, which lowers the totals
        const noMicro = sumItems(
            rangeItems.filter(
                (i) => i.foodId < 0 && MICRO_KEYS.every((k) => !i.micro[k]),
            ),
        );
        const note = noMicro?.calories
            ? `<div class="small help top-20">${S.microMissing(fmt((noMicro.calories / sumItems(rangeItems).calories) * 100))}</div>`
            : "";
        $("micro-chart").innerHTML = `<div class="h-list">${microBarsHtml(sorted)}</div>${note}`;
    }
};

/* --- Toggles --- */

rangeArea.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    shiftRange(+button.dataset.add);
    renderStats();
});

let activePeriod = null;

periodArea.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button || button === activePeriod) return;

    activePeriod.classList.remove("active");
    activePeriod = button;
    activePeriod.classList.add("active");
    periodArea.firstElementChild.style.transform = `translateX(${activePeriod.dataset.i * 100}%)`;

    period = +button.dataset.i;
    currentDate = new Date();
    renderRange();
    renderStats();
};

onChips($("source-mode"), (v) => {
    sourceKey = v;
    renderStats();
});

onChips($("tag-mode"), (v) => {
    tagKey = v;
    renderStats();
});

let lastWidth = window.innerWidth;
window.addEventListener(
    "resize",
    debounce(() => {
        if (window.innerWidth === lastWidth) return;
        lastWidth = window.innerWidth;
        if (page === pages.stats) renderStats();
    }, 200),
);

// ==========================================================================
// 27. INIT
// ==========================================================================

document.querySelectorAll("input:not([type=file])").forEach((input) => {
    input.setAttribute("readonly", "true");
    input.addEventListener("focus", () => input.removeAttribute("readonly"));
});

(() => {
    setLanguage();
    navigator.storage?.persist();
    loadAll();
    loadStarterFoods();

    page = pages.diary;
    link = navLinks.diary;
    activePeriod = periodArea.querySelector(".active");

    renderDiary();
    // The start screen until the profile is saved
    if (!read("person", null)) {
        document.body.classList.add("start");
        renderPage("person", false);
    }

    // today is frozen at load: refresh it when the tab becomes visible (date change)
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) return;
        const now = new Date();
        if (getDateKey(now) === getDateKey(today)) return;
        today = now;
        calendarPages = {};
        if (page === pages.diary) renderDiary();
    });

    if (navigator.serviceWorker) {
        // Reload on an update, not on the first install
        const hadController = !!navigator.serviceWorker.controller;
        navigator.serviceWorker.register("sw.js", {updateViaCache: "none"});
        navigator.serviceWorker.addEventListener(
            "controllerchange",
            () => hadController && location.reload(),
        );
    }
})();
