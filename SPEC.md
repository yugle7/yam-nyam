# Food Diary (`yamnyam`) — Implementation Specification

Working contract for an LLM agent modifying the app. The source code is the final authority for
implementation; this document defines intent, data contracts, invariants, and safe change points.

## 0. Agent Brief

- Static SPA: `index.html`, `style.css`, `script.js`.
- All application logic belongs in `script.js`.
- Foods of the user are `foods` (localStorage): the starter set of the language (`foods/<lang>.jsonl`),
  foods the user created (negative ids) and cloud foods the user used. Cloud foods found in a session stay
  in memory (`cloudFoods`) until used.
- Main data path: `getActiveFoods()` → search/parser/matching → meal items or recipe ingredients →
  `sumItems()` → diary and statistics.
- Preserve per-100-g nutrition, item grams, food IDs, archived-food exclusion, and local-first
  behavior.
- Foods are scored as the cloud function scores them (section 5), so a local confidence and a cloud one are
  on one scale. A confident local match is `>= CONFIDENT_MATCH` (`0.9`): below it the cloud is asked, since
  the food may be another one with almost the same words ("хлеб" → "банановый хлеб", 0.83). Foods of the
  user have an edge of `USER_EDGE` (`0.05`): one of them is confident from `0.85` (`isConfident`), and a
  cloud answer is taken only when its confidence beats the best food of the user by more than `0.05`.
- Never save a meal with zero items or any `foodId == null` item.
- Reuse existing sheets, cards, tags, icons, numeric masks, and translations.
- Do not add frameworks, dependencies, modules, or additional JS files.

## 1. Scope and Constraints

### Product

Single-user, offline-first food diary installed as a PWA. The user can:

- record meals by text parsing, voice, photo recognition, search, or quick picks;
- track calories, macros, micronutrients, health score, water, sleep, steps, and weight;
- create/edit/archive products, dishes, and recipes;
- view diary history and 13 statistics charts for day/week/month;
- export/import all local data;
- save an encrypted copy on the server for 7 days and restore it by key (section 15).

Out of scope: accounts, continuous cross-device sync, barcode scanning, social features, medical advice,
readable server-side meal storage (the server keeps only the encrypted copy), keeping photos anywhere (a photo
only goes to the recognition function, section 14).

### Hard rules

- Vanilla HTML/CSS/JS only; no build step, package manager, imports, or external libraries.
- Keep all logic in `script.js`.
- Preserve existing file structure and script order: `data.js` → `script.js`.
- New user-facing text belongs in both RU/EN translation sets. Existing hardcoded `OK` controls are
  intentional.
- Preserve existing layout, UI patterns, data compatibility, and behavior unless explicitly changed.
- Avoid `??`/`??=`; use explicit null checks in the current style.
- Do not leave temporary test files or servers behind. `tests.html` is the permanent autotest page.

### Files

| File | Role |
| --- | --- |
| `index.html` | App shell, pages, sheets, dialogs, nav |
| `style.css` | Layout, components, themes |
| `script.js` | State, logic, rendering |
| `data.js` | RU/EN translations, defaults |
| `sprite.svg` | Shared icons |
| `sw.js` | Service worker/cache |
| `manifest.webmanifest` | PWA metadata |
| `privacy.html` | Privacy page |
| `tests.html` | Autotests: run the app in a sandboxed iframe (not cached, not linked from the app) |
| `foods/ru.jsonl`, `foods/en.jsonl` | Starter foods of each language: ≤200 records of the cloud function (one per line, without `confidence`); not in the SW cache |

Starter sets: popular, varied foods of every group (grains, bread, dairy, eggs, meat, fish, vegetables, fruit,
nuts, soups, mains, salads, fast food, sweets, drinks, oils and sauces); the compositions differ by language.
Built by asking the function of the language for each name and taking the record when its confidence is
`>= 0.95` and it has no brand; a name it was found by, if different, is added to `names`.

## 2. Architecture and State

```text
foods + cloudFoods
   ↓
getActiveFoods()
   ↓
match/rank/parse/search
   ↓
meal.items / recipe.ingredients
   ↓
sumItems()
   ↓
diary, stats, totals
```

Runtime state:

```js
foods             // foods of the user: starter, created, used cloud foods
cloudFoods        // cloud foods found in this session and not used yet
meals             // saved meals
person            // body data, goals, targets
logs              // water, sleep, steps, weight arrays
meal              // current meal draft or null
dish              // current food editor state or null
S, lang           // translations and language
favorites, recents, tags
```

On boot: choose RU/EN from `navigator.language`, apply translations, load local data, load the starter
foods unless loaded (`loadStarterFoods`), render today (or the start screen while the profile was never
saved, section 13).

Starter foods: until localStorage `starterFoods` is `true`, every launch fetches `foods/${lang}.jsonl` from
the app origin and adds each record (`refFood`) whose id is not in `foods`; the flag is set after they are
saved. Offline the fetch fails silently and is repeated next launch, even if the user has foods already.
Reset removes the flag and loads them again.

### Canonical terms

| Term | Meaning |
| --- | --- |
| Active food | Non-archived food of `foods` or any of `cloudFoods` |
| Resolved item | Meal item with a non-null `foodId` |
| Unresolved item | Meal item with `foodId == null`; red card |
| Fragment | Temporary normalized parser key on a draft item |
| Food editor | `#dish-page`, the product/dish/recipe form/detail view |
| Search sheet | Normal search |
| Quick sheet | Search opened by the star icon |
| Cloud food | Food returned by the cloud function: in `cloudFoods` until used, then in `foods` |
| Created food | Food the user created in the food editor: negative id |

### Conventions

- Timestamps are milliseconds.
- Day key is `YYYYMMDD` from `getDateKey(date)`.
- Dates/times are local.
- `parseNumber` accepts comma/dot; blank/invalid → `null`.
- Display decimals use a comma.
- Inputs use bounded numeric masks.

## 3. Data Contracts

### Food

```js
{
  id, kind: "product" | "dish" | "recipe",
  ru, en, aliases: [],
  nutrition: { calories, protein, fat, carbs, fiber, sugar, freeSugar, salt, satFat, transFat,
               water, alcohol, lactose, starch, cholesterol, caffeine },  // g; cholesterol, caffeine mg
  micro: { vitaminA, vitaminC, vitaminD, vitaminE, vitaminK, vitaminB1, vitaminB2, vitaminB3,
           vitaminB5, vitaminB6, folate, vitaminB12, omega3, omega6, omega9,         // VITAMIN_KEYS
           calcium, iron, potassium, magnesium, zinc,
           phosphorus, copper, manganese, selenium, iodine } | null,                 // MINERAL_KEYS
  ingredients: [{ foodId, grams }],
  yieldGrams: number | null,
  servingGrams, pieceGrams, sliceGrams: number | null,
  tspGrams, tbspGrams, cupGrams: number | null,  // catalog sizes of the spoons and the 240 ml cup
  plateGrams, packGrams, handfulGrams: number | null,  // catalog sizes of the containers
  density,                        // g per ml, 1 when unknown
  healthScore: number | null,
  tags: [], allergens: [],        // ALLERGENS keys
  cooks: [], equipment: [], brand: "",  // catalog keys; names in data.js (equipment: [record.equipment])
  archived: boolean
}
```

- Nutrition is per 100 g. Keys added later are missing in older saved foods and items: they count
  as `0` (`alcohol = 0` in `computeHealth`, `|| 0` in sums).
- Micro units: `MICRO_UNITS`; daily values: `MICRO_NORMALS` (FDA; omega-3/6 NIH adequate
  intake; omega-9 has no norm of its own, so it gets the monounsaturated fat norm of
  MR 2.3.1.0253-21: 10% of 2000 kcal ≈ 22 g).
- `ALLERGENS` (32): the 14 of TR CU 022/2011 without aspartame (cowsMilk, eggs,
  gluten, treeNuts, peanuts, soy, fish, crustaceans, molluscs, sesame, mustard, celery, lupin, sulfites),
  lactose and other common ones (buckwheat, goatsMilk, peas, kiwi, corn, redMeat, honey, rice, oats,
  banana, avocado, quinoa, seeds, tuna, chicken, pork, beef), in this order in the UI. The keys are
  those of the cloud food function; names: `allergenNames` in `data.js`.
- Cooking methods, equipment and brands of catalog records are keys too; their names are
  `cookNames`, `equipmentNames` and `brandNames` in `data.js`. The words of a query that name them are
  `cookPhrases`, `equipmentPhrases` and `brandPhrases` (phrase → key, the tables of the cloud function in the
  initial form of the words), and `cookPreps` gives the general method of each cooking method.
- `servingGrams` is the default search portion: `sizes.middle`, else `medium`, else `plate`, else 100.
- `pieceGrams` is used for piece conversion; fallback is serving grams.
- `sliceGrams` (`sizes.slice`) weighs a chunk or a slice: «кусок», «ломтик», «slice»; fallback is `pieceGrams`,
  then serving grams. «хлеб 2 куска» → 60 г, not two servings of bread; a piece never takes the slice («лимон
  1 шт» is not 8 г).
- The containers weigh their catalog sizes, as the units of the cloud: `plateGrams` (`sizes.plate`) a plate or a
  bowl, `packGrams` (`sizes.pack`, else `sizes.large`) a pack, a can or a bottle, `handfulGrams` (`sizes.handful`)
  a handful; without the size, the serving.
- `ingredients` is non-empty only for app-created recipes.
- IDs: catalog foods (starter and cloud) keep the catalog id, shared by the RU and EN catalogs; foods the
  user creates get `nextFoodId()`: one less than the smallest id, `-1` first. Editing keeps the id.
- Catalog records are converted by `refFood()` (see section 6) through `CATALOG_PATHS`: Food key → paths
  in the record, the first with a value wins (`salt` = `minerals.na / 400`). The record's `estimated` (values
  the catalog estimated rather than measured) is not kept: the user does not need it.
- Archived foods are excluded from active search, favorites, and quick picks.

### Catalog record (starter files and cloud)

One JSON object per food, in the format of the cloud function (section 6); values per 100 g:

```js
{
  id, name, kind,               // name: lowercase, in the catalog language; id is referenced by meals; kind "dish", default "product"
  nutrients: { energy, protein, fat, carbohydrate, fiber, sugar, free_sugar, fat_trans, alcohol,
               water, lactose, starch, cholesterol, caffeine },
  vitamins: { a, c, d, e, k, b1, b2, b3, b5, b6, b12, b9, "omega-3", "omega-6", "omega-9" },
  minerals: { ca, fe, k, mg, zn, p, cu, mn, se, i, na },  // na mg → salt = na / 400 g
  fatty_acids: { saturated, "omega-3", "omega-6", "omega-9" },  // cloud omega acids are here or in vitamins
  sugars: { lactose },           // cloud records: lactose is here or in nutrients
  sizes: { middle, medium, plate, piece, slice, tsp, tbsp, cup },  // grams: serving, piece, slice, spoons, 240 ml cup
  names: [],                     // synonyms for search
  allergens: [], cooks: [], equipment, brand   // keys (equipment: one string key); absent when none
}
```

- `refFood()` in `script.js` converts records (starter and cloud) to Food: capitalized `name` →
  `ru` and `en` (a catalog has the names of its language), `names` → `aliases`.
- Missing keys count as `0`; other catalog keys are ignored.

### Meal and item

```js
meal = {
  created, eaten, key, type: 0|1|2|3,
  items, tags, note
}

item = {
  foodId: number|null, name, grams,
  nutrition: Nutrition|null, micro: Micro|null,
  healthScore: number|null, fragment?: string
}
```

Meal types: `0 snack`, `1 breakfast`, `2 lunch`, `3 dinner`.

- `meal.created` is the meal identity.
- `fragment` exists only on draft parsed items and is stripped before save.
- Stored item (localStorage and export): `{foodId, grams}` (`storedMeals()`, ~30 characters instead of
  ~690). `loadMeals` expands them with `makeItems` (`makeItem(findFood(foodId), grams)`), so `loadFoods`
  runs first; the rest of the code sees full items. The foods of saved meals are always in `foods`: cloud foods are kept
  on save, deleted foods stay archived. Editing a food changes past days: `dishSave` reloads the meals.
- Recipe ingredients are `{foodId, grams}` too.
- Unresolved means `foodId == null`; such items are never saved.

### Person, logs, misc

```js
person = {
  sex: 0|1, birthdate: YYYYMMDD|0, height, weight, activity,
  targets: { sleep, steps, water, weight },
  goals: { calories, protein, fat, carbs, fiber, sugar, salt, satFat },
  manual: [],
  allergens: []                 // ALLERGENS keys the user reacts to; DEFAULT_PERSON fills it on load
}

log = { key: YYYYMMDD, date, value }
```

- Logs are separate arrays: water, sleep, steps, weight.
- One value per day per log; editing replaces it.
- Recents: up to 50 unique `{foodId, grams, date}`, newest first.
- Favorites: food IDs.
- Tags: strings; defaults come from the active translations.

## 4. Storage and Lifecycle

localStorage keys:

```text
meals, foods, person, weight, water, sleep, steps, tags, favorites, recents
```

Service keys (not exported, removed by reset): `starterFoods` (starter set loaded), `backupKey` (the key of the
server copy).

Nothing else is stored: no IndexedDB, no photos.

- `saveMeals()` sorts by `eaten` and invalidates calendar caches.
- `savePerson()` recalculates derived goals/targets before writing.
- Read errors use fallbacks and warn; write errors show a localized storage error.
- Invalidate derived caches (`foodsCounter`, `calendarPages`) when inputs change.
- A saved meal is cloned before editing so cancel does not mutate storage.

## 5. Food Matching and Ranking

Active list:

```js
[...foods.filter(f => !f.archived), ...cloudFoods]
```

Every active food is scored as the cloud function scores its candidates (`search.py` of the catalog), without
its stage of selecting candidates by keys.

- Normalization (`normalizePhrase`): lowercase, `ё→е`, remove punctuation, a fraction is one word («3,2» →
  «3.2»), split hyphens/whitespace, Russian stemming (`ruEndings`), basic English plurals. The cloud uses the
  initial forms of the words (pymorphy3); stems are close, and frequent forms the endings miss go through
  `wordForms` of `data.js` first: «чая» → чай, «яиц» → яйцо, «печенек» → печенье, «cookies» → cookie.
- Parse (`parseQuery`): the phrases of `brandPhrases`, `cookPhrases` and `equipmentPhrases` in the query; a
  parse for each combination of one brand, one cooking method and one equipment or none of them, their words
  apart. The other words are the name (`nameWords`): without `functionWords` and repeats, a word of
  `attachedWords` (negation, purpose) stays with the next one: «кофе без сахара» → кофе, «без сахар». A parse
  with nothing (function words only: «в» of «кофе 3 в 1») is dropped: without the candidates of the cloud it
  would give every food `EMPTY_NAME`.
- Names of a food (`foodWords`): its name (weight 1) and aliases (`ALTERNATIVE_NAME`, 0.96), each with all
  its words and without the words of its own brand, cooking methods and equipment («латте kfc» of `kfc` →
  латте).
- Words (`similarity`): the same → 1; the same first letter → the rapidfuzz ratio `2 × common letters / sum
  of lengths` from 0.8, else 0. «кофэ» ≈ «кофе» 0.86, «суши» ≠ «суп». A word of a brand phrase (`brandWords`)
  matches only itself, as in the cloud: «milka chocolate» is not milk chocolate (0.5, not 0.94), «coke» not
  «cooked»; but «cesar salad» no longer finds Caesar salad offline (Little Caesars).
- Name (`nameSimilarity`): F-measure with recall twice as important: recall is the mean best similarity of the
  words of the query, precision that of the words of the name. «хлеб» → «банановый хлеб» 0.83, «банановый
  хлеб» → «хлеб» 0.56. An empty name of the query (only a brand: «кока кола») gives 1 for an empty name of
  the food and `EMPTY_NAME` (0.5) for another.
- Factors (`keyFactor`, `cookFactor`; the food has another one / none / the query has none): brand 0.3 / 0.5 /
  0.95; cooking method 0.5 / 0.7 / 0.98, the same general method (`cookPreps`) 0.85, a fresh or raw food for a
  query without a method 0.99; equipment 0.8 / 0.8 / 0.99 (the cloud gives 0.95 for none when the methods of
  the food are usual for the equipment; the app does not know them).
- `scoreFood(parses, food)`: the best parse of name × brand × cooking method × equipment. Not taken from the
  cloud: completeness of the data, raw food, «без X» met by the data, spelling variants, colloquial words.

`rankFoods(query, activeFoods)`:

- empty query → `[]`;
- keep candidates with confidence `>= 0.5`;
- sort by confidence, food of the user before a cloud food, favorite, usage frequency, shorter name.

`matchFood` returns the top candidate or `null`.

Limits:

- normal search: 50 results;
- empty query: alphabetical, except Recent/Frequent quick lists;
- recent/frequent quick lists: 10 items each.

## 6. Cloud Food Enrichment

### Request

`CLOUD_FOOD_API_URL[lang]`: the function of the app language (RU and EN catalogs share record ids).

```text
CLOUD_FOOD_API_URL = https://functions.yandexcloud.net/d4enp13s8b7ud4jp9hgu
GET <url>?query=<piece of text>
```

- `fetchCloudFood(text)`: one request per piece of text with its quantity («пол литра молока», «хинкали 3 шт»),
  `clean()` (keeps «3.2%»), lowercase, URL-encoded; the pieces of a meal are requested in parallel. The
  answer is `{food, grams}` or `null`.

### Response

One catalog record (section 3) with `confidence`, or `null` when nothing is found:

```js
{
  id, name, names: [], kind,
  nutrients, vitamins, minerals, fatty_acids, sizes,
  allergens, cooks, equipment, brand,
  confidence,                   // 0..1, how well the food matches the query
  amount                        // the quantity read from the query: {value, unit, grams}; none without one
  // other keys (estimated, sugars, amino_acids...) are ignored
}
```

«пол литра молока» → `{value: 500, unit: "ml", grams: 500}`, «2 яйца» → `{value: 2, unit: "piece", grams: 102}`.

- The answer is compared with the foods of the user on the name: the piece without the quantity the app
  reads (`parseQuantity`).
- `grams` is `amount.grams` only when the app read no quantity in the piece («a spoonful of honey» → 21 г);
  otherwise the app counts the grams itself and `grams` is `null`.
- `whole`: the words of the query with the number the app read go in a row in the name of the answer, each may
  differ by a letter (`similarity` ≥ 0.8); when the cloud read a quantity (`amount`), the query without one of
  its quantities (`withoutAmounts`) is taken. «ессентуки 17», «7up», «пиво балтика 7 экспортное», «каша 5
  злаков» → «многозерновая кашка 5 злаков»; «хлеб 8 злаков 2 куска», «2 куска хлеба 8 злаков» → «хлеб 8
  злаков» and 2 chunks, 60 г. The number is part of the name, `grams` is the grams of the cloud or one serving
  of the food, not 17, and the confidence of such an answer is the cloud's. «сыр 4» → «киш 4 сыра» (0.86) is
  not: the words are not in a row; «гречка 200 г» → «гречка» is not: no number is left in the name. Checked
  on 137 answers of the real function to the pieces and parts of the benchmark and other phrases: no wrong
  `whole`.

- The confidence of the answer is the cloud's: it is on the scale of `scoreFood`, and the cloud also knows
  typos and colloquial words («картоха» → картошка 0.97, the app 0). The app scores the answer itself
  (`scoreFood(parseQuery(name), refFood(r))`) only when it took a number for the quantity and the cloud read
  no quantity and the number is not `whole`: «сыр 4» → «киш 4 сыра» is 0.71 for «сыр».
- `confidence < CLOUD_MATCH` (`0.8`, the bar of the cloud itself) → ignored: a weak match is another food. An
  answer of a brand of the query (a parse with the brand of the record) is taken from `EMPTY_NAME` (`0.5`): the
  cloud gives a query of a brand only no more («ред булл» → энергетический напиток Red Bull, «pringles»).
- `confidence <= best match among userFoods() + USER_EDGE` → ignored: the food of the user wins
  ("гречневая": гречка 0.8 by «гречневая каша» beats an answer of 0.83, not one of 0.9; «латте kfc» → the
  same latte of KFC as the user's). For a `whole` answer the foods of the user are matched with the whole query,
  the number is part of the name: «pizza 4 cheeses» → pizza 4 cheeses, not the user's «Pizza, cheese».
- On the 1067 labeled queries of the benchmark of the cloud function (743 RU, 324 EN), one food per query, the
  right food is found for 93.5% RU and 93.8% EN with the cloud (78.2% and 75.3% with the word check
  `resemblesQuery` before), and 43.5% and 40.7% without it on the starter set (40.0% and 41.7%); a wrong food
  without the cloud for 14.7% RU and 11.1% EN (27.1% and 23.5% with the weak match from 0.5), the rest stays
  unknown.
- Converted by `refFood({...r, names: [...names, name]})`: the name becomes a synonym so the food is found
  locally from now on; not when only the cloud read the quantity (the name holds its words). Kind is the
  record's, `product` by default; the catalog id is kept.
- `null`, non-2xx, invalid JSON, or network error → no food for that name.
- Failure is silent and MUST NOT interrupt the current flow.

### Merge

```js
mergeCloudFood(food):            // true when added to the search
  if getActiveFoods() has food.id: return false                         // the user or the session has it
  cloudFoods.push(food); return true
```

A food of the user of the same name is no reason to skip the answer: `fetchCloudFood` gives a food only surer
than every food of the user, so «вареная картошка» → вареная is added next to the user's «Картофель (жареное)».

A cloud food lives in memory only; `findFood` looks in `cloudFoods` first, then in `foods`.
`keepFoods(ids)` moves the cloud foods with these ids to `foods` and saves; it runs on meal save (item
food ids), on favorite toggle and on recipe save (ingredient ids), since they refer to foods by id.
`putFood(food)` replaces the food with the same id in `foods` (or appends it) and drops it from
`cloudFoods`: a deleted food chosen again from the cloud comes back with its id and the catalog data.

### Triggers and guards

Search:

- Query non-empty, no confident local match (`isConfident`), not quick mode, tab `all` or `product`.
- Ineligible tabs: dish, recipe, quick tabs.
- `cloudSearchKey` prevents repeating the same `tab:query` request.
- Reset key on open, query change, or tab change.
- On merge success, rerender through normal local search: the cloud food leads it.

Meal:

- `parseMeal` leaves a weak local match (not `isConfident`: a food of the user below `0.85`, a cloud food of
  the session below `0.9`) unresolved, so it waits for the cloud. Without a food of the cloud for it (`null`)
  the weak match is taken from `WEAK_MATCH` (`0.6`); below it the food stays unknown rather than another one:
  «куриный бульон» → куриное яйцо (0.5), «торт наполеон» → торт медовик.
- After parse, `loadCloudItems` requests the fragments of the unresolved items, the pieces split by «и»,
  «с» (`splitJoined`), which may be one food: «хлеб с маслом» → бутерброд с маслом, and the parts split by
  quantities, which may be a name with its number: «пицца 4 сыра». An answer with the number in its name
  (`whole`) keeps the part whole; any other answer to a part is not used. An answer to a joined piece is one
  food only when the app's own score of it (`scoreFood`) or the cloud's confidence is `>= JOINED_MATCH`
  (`0.95`): a name without other words («хлеб с маслом» 0.96, «вареники с картошкой» of Ашан 0.95 of the app)
  or a typo the cloud knows («чаек с лимоном» → чай с лимоном, 0.98 of the cloud). The cloud takes several
  foods for one with other words, below both: «гречка и котлета» → котлеты из гречки с авокадо (0.91 of the
  app, 0.9 of the cloud), «tea and cookies» → glazed tea cookies. About one request more for a text without
  commas, sent together with the others.
- `cloudAnswers` keeps the answer of each piece of text: `{food, grams, whole}` when its food is merged or the user
  or the session has a food with its id (then that food, with the grams of the cloud: «a spoonful of coffee» →
  the starter coffee),
  else `null` (none found, no network, or another local food of the same name). `parseMeal` takes the food and grams of the
  answer; with `null` the weak local match from `WEAK_MATCH`; a piece with a food is not split.
- `cloudMealNames` prevents repeating the same set; `cloudAnswers` is cleared on meal open, so a meal
  opened again with the network asks again.
- The answer is applied by `applyParse()` while the meal is open; it keeps changed items.
- Loop terminates: every asked piece gets an answer in `cloudAnswers`.

## 7. Search

Opening:

- `icon-search` → normal search for a meal or ingredient.
- `icon-star` → quick picks.
- `icon-plus` → blank food editor.

Normal tabs: `all`, `product`, `dish`, `recipe`.

Quick tabs: `recent`, `frequent`, `favorites`, `my`.

- My = all non-archived foods of `foods`.
- Quick favorites live under the star tab; there is no normal favorites tab.
- Active tab has an accent underline.

Results show the name with the brand, the cooking methods and equipment line, calories/100 g, health bar,
and a favorite-star button.

Brand, cooking methods, equipment (keys, names in `data.js`):

- `foodName(food)`: name, then the brand after a hyphen: «Латте - KFC»; search results, quick lists, portion
  sheet title and the dish-form suggestion.
- `item.name` (`makeItem`) is the name only: the diary (`#day-meals`), the repeat suggestion, statistics
  and the day's allergens show no brand.
- Meal item cards (`#meal-items`, `itemHtml`): the name, then the brand in small accent letters
  («Латте <small accent>KFC</small>»), and the `foodDetails` line under it (one line, ellipsis), all in one
  `.name` block; grams stay level with the name. Under them calories and macros (`macrosHtml`), apart by a
  12px gap instead of commas: «184 ккал   Б 7   Ж 1   У 40» (`spacedHtml`, `.spaced`); so are the total
  line under the items and the ingredients, the sources chart labels («Гречка   120 г») and the summaries
  of the macros, meals and nutrients charts.
- `foodDetails(food)`: cooking methods, then equipment, comma-separated: «жареное, сковорода»; small grey
  line under the name in search results, quick lists, meal item cards and the dish-form suggestion. Not in the
  diary or the portion sheet: it opens from a card that has the line.
- No line when empty; keys missing from the dictionaries are not shown. Dictionary text is not passed
  through `clean()` (it would drop the commas).

Selection:

- Clicking a result adds it to the current meal or recipe.
- Recent quick result uses saved grams; otherwise serving grams or 100 g.
- Favorite star toggles favorites without selecting.
- Search result cards do not open the editor directly.

Ingredient search excludes the recipe being edited.

## 8. Meal Page and Parser

### Header and controls

- Date/time via picker.
- New meal type from hour: 05–10 breakfast, 11–15 lunch, 16–20 dinner, otherwise snack.
- Type button cycles breakfast → lunch → dinner → snack.
- `meal-text` max 200 chars; parse after 400 ms; Enter flushes and blurs.
- Camera: the photo goes to the recognition function; its text joins the meal text and is parsed, like
  speech (section 14).
- Mic: append speech and parse.
- Search: normal search.
- Star: quick picks.
- Plus: blank food editor.

### Repeating a meal

- A new meal with no items and no text shows `#meal-same` under the text field (`renderSameMeal`, run by
  `renderMealHeader`, `renderItems` and text input): the last saved meal of the same type in the 7 days
  before the meal's day, compact: only its names, «Овсянка, Кофе».
- A tap adds the same foods and grams (`makeItems`: `makeItem` from the current foods) and its tags;
  items or text hide the line.

### Parsing

The app splits the text itself, the same with the network and without it; the cloud only finds the foods.

1. `splitParts`: by semicolon, newline, comma not between digits and the end of a sentence (a period before a
   capital letter: «Гречка 150 г. Кофе», but not after an abbreviation of one or two letters with a capital:
   «Dr. Pepper»); then `normalizeAmounts`. A part of a cooking method or equipment only (a parse without a name
   and a brand) joins the part before it: «chicken breast, grilled», «курица, жареная». `splitPieces` splits each
   part by `splitByAmounts` unless the part is a food whole: `namedFood` or a `whole` answer of the cloud.
2. `normalizeAmounts`: number words of both languages (`numberWords` in `data.js`) become numbers, and
   consecutive ones add up: «пять» → 5, «двести пятьдесят» → 250, «полтора» → 1.5, «пол литра» → «0.5
   литра», «половина» → 0.5, «пару» → 2 (not after «на»: «на пару» is steamed). «пол» glued to a unit
   halves it: «полкило», «поллитра», «полстакана». Spoons become `чл` / `стл`. The English fillers «a», «an»,
   «of» are dropped: «half a banana», «a couple of eggs». «процент(а, ов)», «percent(s)» become `%`, and a
   space before `%` goes: «творог 9 процентов», «молоко 3,2 %» → «9%», «3,2%».
3. `splitByAmounts`: a quantity (a number with its units, `isAmount`) starts or ends a food without a comma.
   - When the piece ends with a quantity, quantities follow their foods: «яйцо 1 шт молоко 200 мл» → «яйцо
     1 шт», «молоко 200 мл».
   - Otherwise a quantity after a food begins the next food («5 яблок 2 яйца», «яблоко 2 яйца» → apple and
     2 eggs), unless another quantity, «и»/«с» or the end follows it: «гречка 200 г 2 яйца», «гречка 200 г
     и котлета». «гречка 150 г кофе» is ambiguous and gives 150 g to the coffee.
   - A connector left at an end goes: «5 яблок и | 2 яйца».
4. `splitJoined`: `and`, `with`, `и`, `с`, `со`, `+` split a piece unless the whole piece is a food: `namedFood`, a
   confident local match, or a food in its cloud answer («хлеб с маслом»).

`namedFood`: a food of the user or of the session whose name or synonym, in the form of a parsed text, is
exactly the piece: «хлеб 8 злаков», «пицца четыре сыра» (both «пицца 4 сыра»), «7up», «glass noodles», «half
and half». `findNamed` also takes the piece without one of its quantities, before or after the name: «хлеб 8
злаков 2 куска», «150 г пицца 4 сыра», «2 slices 5 grain bread». The numbers and units of the name are no
quantity: `parseMeal` takes the food by its own name with the quantity besides the name, else one serving.
Only a piece with a digit or a unit is looked up; the parsed names are cached per food (`parsedNames`), so
parsing is no slower (about the same time for 10 pieces with 198 foods and with 3200 foods as without it).
Not found: a name in another case («2 куска хлеба 8 злаков», the cloud knows it) and a name among other foods
without a comma («гречка 150 г пицца 4 сыра»). `parseQuantity` does not use it: `applyParse` compares the
grams of an old item with its quantity, which must not depend on the foods.

`parseQuantity`:

- `normalizeAmounts`;
- first whole number not followed by `%`; comma/dot decimals («молоко 3.2% 200 мл» → 200 ml of
  «молоко 3.2%»: a percent is part of the name); a number glued after a letter is part of the name too: «кофе x2»
  is no quantity, perhaps a food the user will create, «сок j7»;
- optional unit; strip quantity from name;
- no unit + count ≤ 20 → pieces;
- no unit + count > 20 → grams;
- no number + countable unit (all but g, kg, ml, l, oz, lb) → one unit: «тарелка борща», «a can of beans»;
- nothing → one piece, `guessed`: the grams of the cloud answer are taken then.

| Unit | Grams |
| --- | ---: |
| g | 1 |
| kg | 1000 |
| ml, l | 1, 1000 × `density` |
| oz, lb («oz», «ounce», «lb», «lbs», «pound») | 28.35, 453.6; only with a number, as grams: «pound cake» is a cake |
| piece | `pieceGrams || servingGrams || 100` |
| slice («кусок», «ломтик», «долька», «slice», «wedge») | `sliceGrams || pieceGrams || servingGrams || 100` |
| tsp | `tspGrams || 5 × density` |
| tbsp | `tbspGrams || 15 × density` |
| cup («стакан», «чашка», «кружка», «бокал», «фужер», «cup», «glass», «mug») | `cupGrams || 240 × density` (240 ml in both languages, as `sizes.cup` of the catalog) |
| serving | `servingGrams || 100` |
| plate («тарелка», «миска», «plate», «bowl») | `plateGrams || servingGrams || 100` |
| pack («пачка», «упаковка», «банка», «бутылка», «pack», «packet», «package», «can», «tin», «bottle», «jar», «box», «bag», «carton») | `packGrams || servingGrams || 100` |
| handful («горсть», «handful») | `handfulGrams || servingGrams || 100` |

`density` (g per ml) comes from the catalog sizes: `cup / 240`, else `tbsp / 15`, else `tsp / 5`, else 1;
the cup goes first since the catalog spoons are uneven (milk: 1.2 by a spoon, 1.0 by the cup; black tea spoons
weigh the dry leaves).
A food the user creates has 1; one copied from the suggestion keeps the source's.

Grams are rounded and at least 1.

### Draft items

Each fragment becomes a resolved item (best local match) or unresolved red card; a weak match
(not `isConfident`) is unresolved until the cloud answers (section 6).

`applyParse` preserves by `fragment`:

- same fragment → keep old item and adjusted grams;
- old unresolved + new resolved → use new food and fragment; grams changed by the user stay,
  others follow the food (pieces, servings);
- otherwise → parsed item.

Interactions:

- resolved card → portion sheet;
- unresolved card → create food with name prefilled; save uses replace and preserves grams;
- Enter/Space mirrors click;
- unresolved save flashes the first red card.

### Save

`saveMeal()`:

- strip fragments;
- snapshot tags and note;
- insert or replace by `created`;
- save meals, update recents;
- return to diary at meal date.

Blocks:

- no items → disabled;
- any unresolved item → block.

Cancel discards the draft. Delete uses confirmation.

Tags: global strings, each begins with a capital letter: the default ones are written so, and a new tag is
capitalized when created in the tag editor («после работы» → «После работы»), so tags are shown as stored
everywhere. Food tags can auto-add to the meal. Default tags (`S.defaultTags`, until the
user edits the list) describe what the foods cannot tell: place (home, eating out, delivery,
visiting) and circumstances (on the go, screen time, stress, after workout); sugar and alcohol are
not tags, the nutrients and the health score show them. Note max 280 chars and auto-opens when
non-empty.

## 9. Food Editor / Recipes

Modes: create, edit, replace unresolved meal item, ingredient view (return to recipe).

Kinds: product, dish, recipe.

Fields:

- name (max 80), serving grams (max 5000), recipe yield (max 5000);
- basis: per 100 g or per serving;
- calories/protein/fat/carbs;
- optional (collapsed «More»): fiber/sugar/salt, freeSugar/satFat/transFat,
  water/alcohol/lactose, starch/cholesterol (mg)/caffeine (mg); water allows up to 5000 for
  drink servings;
- micronutrients in amount or %DV mode, in two sections: vitamins (`VITAMIN_KEYS`, with
  omega-3/6/9) and minerals (`MINERAL_KEYS`); two decimals (copper, manganese);
- units sit inside the fields of the expanded section (`.unit-field`), localized: nutrients `S.g`
  (cholesterol, caffeine `S.mg`), micros `S[MICRO_UNITS[k]]` (`g`, `mg`, `mcg`); the
  calories/protein/fat/carbs row has none, it is too narrow for «ккал»;
- allergens: chips of `ALLERGENS`, any number; a food opens with its allergens; a recipe gets the
  allergens of each added ingredient (they can be unselected);
- ingredients (recipe);
- tags.

Validation:

- product/dish: name required, basis > 0, protein+fat+carbs ≤ 100 g;
- recipe: name required, at least one ingredient, total grams > 0;
- missing nutrition inputs are 0; calories may be 0.

Recipe calculation:

```text
sum nutrient += food.nutrition[k] * grams / 100
sum grams += grams
per-100g = total / (yieldGrams || total grams)
```

- Recipe macro/micro fields are read-only and update live.
- More than one ingredient shows total macros and grams.
- Serving placeholder is yield when available, else 100.

Save:

- new food gets `nextFoodId()` (negative);
- editing any food (starter, cloud, created) keeps its ID and the fields the form has not (aliases,
  the unit sizes, cooks, equipment, brand: taken from `dish.base`); `putFood` replaces it in `foods` (a cloud
  food enters `foods`);
- a recipe keeps its cloud ingredients (`keepFoods`);
- name is saved to both `ru` and `en`;
- build complete Food, save, then close to meal/recipe/return.

Archive (foods of `foods` only; the button is hidden for a cloud food not kept) sets `archived: true`,
removes from favorites, saves; the food is never removed, historical meal items stay. The question
does not promise unchanged records: edits change them.

Name suggestion (new food only):

- while the food is new (`dish.editing` null), not a recipe, and only the name is filled
  (`dishHasOnlyName`: no nutrients, micros, serving, tags or allergens), 500 ms after typing and from
  3 characters, `suggestFood(name)` looks for a food of the user (`isConfident`) or else asks the cloud
  (`fetchCloudFood`, with the user edge of section 6);
- the found food shows under the name in grey (`#dish-suggestion`): name with brand, and the cooking
  methods and equipment line; typing the name hides it until the next answer; filling anything else
  hides it (`updateDish`, chip clicks);
- a tap opens the food as a copy (`openDishPage({food, action, copy: true})`): every value (name, kind,
  nutrients, micros, allergens, tags, serving) is in the form, and its other fields (cooks,
  equipment, brand, the unit sizes, aliases) are kept from `dish.base`; saving makes a new food (negative id);
- an existing food gets no suggestion and no auto-prefill.

## 10. Portion Sheet

Opened from a resolved meal item or recipe ingredient.

- title (name with brand), grams input, minus/plus, create/delete/OK;
- max 5000 g, min 1 on save;
- step = serving grams or 100;
- OK saves and recalculates recipe if ingredient;
- delete removes item/ingredient;
- unknown item can open creation.

Portion title click:

- reads stored food ID;
- closes portion sheet;
- opens food editor/detail page.
- from a recipe ingredient: snapshot and restore the recipe form on close; do not add the ingredient
  again.

## 11. Diary and Logs

Calendar:

- Monday-first, swipe/arrow month navigation;
- future dates muted; selected date enlarged;
- health-colored mark scaled by calories vs goal;
- normalization/streak text above month;
- date click rerenders day;
- the chosen day (`#chosen-day`) has the full month: «22 декабря», «22 december» (`getDateText(date,
  S.monthsGenitive)`); other dates use the short `S.mons`: «22 дек».

Day view:

- rings for calories/protein/fat/carbs; a day without meals has none, and `#day-rings:empty` is hidden with its
  padding;
- rings for weight/steps/sleep/water; click opens log editor; for a day without its own steps, sleep or water
  the editor starts from the day before (`openLogSheet`), and only the check writes it into the day;
- meal cards show time, type, tags, names, calories, health bar; tags in one line of 10px accent letters,
  comma-separated: «Дома, Перед экраном»; the names wrap onto more lines (line height 1)
  instead of an ellipsis;
- meal click opens an editing clone;
- `#day-micro` in sections: allergens (the day's foods that have any, each name once in grey, in one
  small line with its `itemAllergens`, «Сырники — коровье молоко, яйца, лактоза, глютен»; those
  marked in the profile are red; the section is left out when there are none), vitamins and
  minerals (%DV bars); section titles use `.caption` (small grey capitals with a top gap), like
  the vitamins/minerals/allergens titles of the food editor;
- empty state when no meals.

Logs:

- water, sleep, steps, weight;
- one value per day; an empty or zero value removes the day's record; minus/plus with bounds/step;
- weight update also updates profile and person rendering.

## 12. Statistics

Periods: day, week (default), month; previous/next range; period change resets to today.

| Chart ID | Content |
| --- | --- |
| `calories-chart` | Intake, target, 7-day average in week view (legend «Сглажено» / «Smoothed») |
| `macros-chart` | Stacked bars: protein/fat/carbs shares of their energy, dashed goal ratio |
| `sources-chart` | Top 7 foods by calories/sugar/salt/satFat (`source-mode`), share of total |
| `meal-type-chart` | Stacked bars: calories by meal type |
| `tags-chart` | All meals and each tag by calories per meal, health score or meal count (`tag-mode`) |
| `water-chart` | Water bars vs target |
| `health-chart` | Health score and average; the average in the title with %: «70 %» |
| `nutrient-chart` | Fiber/sugar/salt/satFat as % of goal, 100% goal line |
| `weight-chart` | Weigh-ins (faint dots in the trend color, a thin stem to the trend shows the deviation), trend, calorie forecast (gray), weight change over the range next to the title |
| `sleep-chart` | Sleep bars vs target |
| `steps-chart` | Steps bars vs target |
| `hour-heatmap` | 7×24 weekday/hour calories |
| `micro-chart` | Micronutrient %DV bars: red < 50%, yellow < 100%, green; note on own foods without micro |

- A chart title (`.card h3`) has the name on the left and its summary value (`.value`, `setChartValue`) on
  the right edge, on one baseline; groups of a summary (`statsHtml`) are apart by the 12px gap, «Б 18   Ж 38
  У 44 %».
- A chart of a single quantity (water, sleep, steps, health, calories outside the week) has no
  legend. Dashed norm/goal lines have no label and no legend item: their value is in the tooltip.
- Water, weight, sleep and steps are hidden in the day period; the heatmap is shown for the month
  only. A chart without data for the period (tags: without tagged meals) is hidden; the sources
  card stays while there are meals, since it holds the nutrient switch.
- Weight change over the range, as on the scales: the last weigh-in in the range minus the weight at its
  start, that is the last weigh-in before the range or, without one, the first in it; empty without a
  weigh-in in the range or with only one and none before.
- Weight shows real weigh-ins only. The trend is an exponential moving average: a weigh-in after
  `n` days moves it by `1 − 0.8ⁿ` (20% a day: a week shows 79% of a real change, a 1.5 kg water swing moves it
  by 0.3 kg); it is drawn from the first weigh-in to the last one.
- The forecast starts from the trend: `+ Σ(day calories − maintenance) / 7700` over logged days,
  where maintenance is the computed `getGoals(person).calories` (manual goals are ignored).

`source-mode` picks the nutrient for sources, `tag-mode` the tag metric. Charts are SVG, responsive on resize, and use the shared hover/tap tooltip. Lines are monotone
cubic curves: smooth, never overshooting the values; only a lone value is drawn as a dot. The
calories, health and weight trend lines have a soft gradient fill below them (half as strong
for the weight trend, whose axis does not start at zero).

## 13. Profile, Goals, Health

Fields: birthdate, sex, height, weight, activity.

Start screen: while localStorage has no `person` (never saved), init adds `body.start` and opens the profile
page without a nav link. CSS hides `.start-hidden` (sleep, steps, water targets and the norms), the nav bar,
and shows `.start-only`: a title with a short explanation (`S.startTitle`, `S.startText`) and the round save
button `#start-done`. What stays: sex, birthdate, height, weight, activity, desired weight, allergies, with
the usual masks and save-on-blur. `#start-done` applies the form (saves the profile even with defaults),
removes `start` and opens the diary. Sex defaults to male (`DEFAULT_PERSON.sex = 1`, male active in the
markup).

Activity levels: `1.20, 1.375, 1.55, 1.725, 1.90`; slider supports 1.0–2.0 and labels nearest.

Automatic goals:

```text
BMR = 10*weight + 6.25*height - 5*age + (sex ? +5 : -161)
calories = max(1200, BMR * activity)
protein = weight * 1.6
fat = calories / 30
carbs = max(0, (calories - protein*4 - fat*9) / 4)
fiber = calories * 0.014
sugar = calories / 40
salt = 0.92 + 0.0023 * calories
satFat = calories / 90
```

Age defaults to 30.

Targets:

```text
sleep: 15.5 / 13.5 / 12.5 / 11.5 / 10 / 9 / 8 / 7.5 by age bands
steps: clamp(8000 + 10*(MIST - 360), 5000, 12000)
MIST = 675.113 + 66.165*sex - 5.353*age - 6.593*bmi
bmi = 10000*weight / height^2
water = weight * 30 ml
weight target = current weight
```

Manual override: editing a calculated field adds its key to `person.manual`; accent label; tapping
the label restores automatic values.

Allergies: the last profile section, chips of all `ALLERGENS` (`renderChips`, like the meal and
food editor tags and the editor allergens); a tap toggles the key in `person.allergens` and saves at once.
`userAllergens(food)` gives the marked allergens of a food; the name is red when it has any on meal item
cards, search results and quick lists. `#day-micro` shows the marked allergens of each food in red. `itemAllergens(item)` gives an item's allergens from its food.

Health score:

```text
sugar = max(freeSugar/10, sugar/50)   // free sugar is often unknown; total sugar counts five times weaker
microCoverage = Σ min(micro[k] / MICRO_NORMALS[k], 1)   // 25 micros
score = 100                           // per 100 g
  - 30*clamp(calories/800)
  - 80*clamp(sugar)
  - 35*clamp(satFat/10)
  - 40*clamp(salt/2)
  - (alcohol >= 1 ? 40 : 0)            // an alcoholic drink, stronger than kvass
  - 40*clamp(alcohol/20)               // strength: beer −48, dry wine −61, spirits −80 in all
  + 10*clamp(fiber/8)
  + 10*clamp(protein/25)
  + 10*clamp(microCoverage/5)
```

Foods saved before `alcohol` was added have none. Round and clamp to 0–100; `0` is a score (sweets, sausages), `null` is unknown. Saved foods
and meal items get their score recomputed on load, so they follow the current formula.
`healthColor(score)`: theme `--red` → `--yellow` (50) → `--green` (100) via `color-mix`.

## 14. Photo Recognition

A photo is never kept: not in the meal, not on the device, not in any storage. It only goes to the
recognition function, and its answer becomes meal text.

- The camera button (`#icon-photo`) opens `#photo-input` (`capture="environment"`).
- `photoBase64`: JPEG of at most `PHOTO_MAX_WIDTH` (1280) px on the longer side, quality `PHOTO_QUALITY`
  (0.82), base64.
- `recognizePhoto`: `POST RECOGNIZE_API_URL {lang, image}` → `{text}`: the meal in words of the app language,
  in the format of the parser («гречка 200 г, котлета»). The camera icon pulses while waiting (`.listening`,
  like the voice).
- `appendMealText(text)` (shared with the voice): appends after a comma, shows the clear button, parses.
- Failure (network, non-2xx, empty text) → `S.photoError` («Не удалось распознать фото»), the text is unchanged;
  nothing is retried. A closed meal ignores the answer.

Function contract (`RECOGNIZE_API_URL`, placeholder until the function exists): `POST {lang: "ru"|"en", image}`,
`image` = base64 JPEG (≤ 1280 px) → `{text}`; the function keeps nothing. CORS for the app
address.

## 15. Settings, Import, Export, Reset

Export `yamnyam-YYYYMMDD.json` (data from `appData()`, the same for the server copy):

```js
{app:"yamnyam", exported, meals, foods, person,
 weight, water, sleep, steps, tags, favorites, recents}
```

`meals` in the storage format (items `{foodId, grams}`), so import writes it as is.

Import validates:

- `app === "yamnyam"`;
- finite person sex/height/weight/activity/birthdate;
- required arrays;
- meals with finite `created`/`eaten` and array items.

Import replaces storage, ends the start screen, reloads state, returns to today. Reset clears storage and
the key of the server copy (the device may go to another person; the copy on the server stays until its 7 days
end, the key only with the owner), hides the shown key, reloads defaults and the starter foods.

### Copy on the server

- Key of the browser: `backupKey` in localStorage, made on the first save from `crypto.getRandomValues`:
  32 characters of `BACKUP_ALPHABET` (base32 without i, l, o, u), shown and copied in groups of 4
  (`k7f3-9qxm-…`). The first 12 characters (60 bits) are the id on the server; the last 20 (100 bits) are
  the password and never leave the browser. One key per browser: saving again replaces the same copy.
- «Сохранить на сервер» (`#backup`): the key goes to the clipboard at once (known before any request, so the
  tap allows it; a refusal is silent), `#backup-box` shows the status (`S.backupFailed` in red), the key with
  a copy icon on its right (`#backup-copy`: copies the key, the icon turns into a check mark for a second)
  and the note «Копия хранится 7 дней…». Then `appData()` is encrypted (`encryptBackup`: AES-GCM with the
  SHA-256 of the password, a new random 12-byte IV each time) and sent as `POST {id, data}`,
  `data` = base64(IV + ciphertext).
- The key is on screen only until another page opens (`renderPage` hides `#backup-box` and `#restore-box`)
  or the button is tapped again: a tap on the open box only hides it, without saving.
- «Восстановить по ключу» (`#restore`) toggles and, when opening, focuses `#restore-key`, a two-line textarea
  (the whole key fits on a narrow screen), and on its right a check icon `#restore-apply` (like the copy icon). `parseBackupKey` accepts the
  key with or without hyphens and in any case. Then `GET ?id=` → `decryptBackup` → `validImport` → question
  `S.restoreQuestion` → `importData`.
- Messages: not a key or not decrypted — `S.backupWrongKey`; 404 — `S.backupNotFound`; network or server
  error — `S.backupFailed`; not valid data — `S.importError`.

Function contract (`BACKUP_API_URL`, placeholder until the function exists): `POST {id, data}` up to 5 MB saves
`backups/<id>` with overwrite; `GET ?id=<id>` → `{data}` or 404. Storage: a bucket with a 7-day lifecycle
rule (overwrite restarts it), CORS for the app address, id format and size checks.

Settings also includes support, mail, and privacy links.

Storage protection: init calls `navigator.storage?.persist()` once per launch; `#storage-status` at the
end of settings says whether the browser may clear the data when space runs low
(`navigator.storage.persisted()`, `S.storageProtected` / `S.storageUnprotected`). Without the API the
warning is shown and nothing fails.

## 16. PWA, Localization, UI

PWA:

- standalone portrait install; maskable icons;
- service worker pre-caches the shell; the starter files are not pre-cached (they end up in localStorage);
- network-first navigation; cache-first static assets;
- non-GET/cross-origin requests pass through;
- cache version: `CODE_VERSION` (shell/assets); a JS/CSS change
  without an `index.html` change reaches users only after a `CODE_VERSION` bump; installs bypass
  the HTTP cache;
- app works offline after first load; the cloud functions (foods, photo recognition, copy) need network;
- day rolls over when tab becomes visible.

Localization/UI:

- language from browser only, no switch;
- new text in both RU/EN;
- plural functions for counts;
- light default, dark via `prefers-color-scheme`;
- safe-area and `dvh`;
- role/tabindex/keyboard for clickable cards/titles;
- dialogs `role="dialog"` + `aria-modal`;
- existing numeric masks and input modes.

Known intentional UI facts:

- Search results have a favorite star, not an edit button.
- Search has no footer/Create action; plus opens a blank product.
- No photos are shown or stored: the camera only feeds the recognition.
- Portion title opens the food editor; ingredient view restores the recipe.
- Hardcoded shared `OK` labels are intentional.

## 17. Failure Handling

| Failure | Result |
| --- | --- |
| localStorage read | fallback + warning |
| localStorage write | localized storage error |
| Cloud request/JSON | empty result, silent |
| Photo recognition | `S.photoError`, text unchanged |
| Server copy | status `S.backupFailed`; restore messages in section 15 |
| Missing food | unresolved/empty |
| Unresolved meal save | blocked, first red card flashes |
| Offline | local diary continues |

## 18. Agent Map

### Key DOM

```text
pages: diary-page, meal-page, dish-page, stats-page, person-page, settings-page
sheets: search-sheet, portion-sheet, tags-sheet, when-picker, log-sheet
shell: modal, overlay, nav-bar
meal: meal-text, confirm, cancel, meal-items, meal-total, meal-note
actions: icon-photo, icon-voice, icon-search, icon-star, icon-plus
search: search-input, search-tabs, search-results, search-back, search-clear
portion: portion-title, portion-grams, portion-minus, portion-plus,
         portion-create, portion-delete, portion-confirm
editor: dish-name, dish-kind, dish-basis, dish-serving-grams, dish-yield,
        dish-calories, dish-protein, dish-fat, dish-carbs,
        dish-micro, dish-micro-mode, dish-vitamins, dish-minerals, dish-allergens,
        ingredients-list, add-ingredient, dish-tags, dish-save, dish-cancel
stats: period, range, source-mode, tag-mode
profile: profile, person-allergens
```

### Key functions

| Function | Role |
| --- | --- |
| `refFood` | catalog record → Food |
| `findFood` | `cloudFoods` first, then `foods` |
| `loadStarterFoods` | starter set into `foods` until loaded |
| `keepFoods` / `putFood` | a used cloud food or an edited food into `foods` |
| `getActiveFoods` | active list |
| `parseQuery` / `scoreFood` / `rankFoods` / `matchFood` | matching |
| `fetchCloudFood` / `mergeCloudFood` | cloud |
| `parseMeal` / `applyParse` / `loadCloudItems` | parsing |
| `makeItem` / `sumItems` | item snapshot/aggregation |
| `computeHealth` | health score |
| `openSearch` / `renderSearchResults` / `pickFood` | search |
| `openPortion` / `savePortion` / `openPortionDetails` | portion |
| `openDishPage` / `readDish` / `closeDishPage` | editor |
| `renderDiary` / `renderDay` / `openMeal` / `saveMeal` | diary/meal |
| `renderStats` / `renderPerson` | stats/profile |
| `loadAll` / `save*` | persistence |
| `photoBase64` / `recognizePhoto` / `appendMealText` | photo recognition (and voice text) |
| `appData` / `exportData` / `validImport` / `importData` | file export and import |
| `encryptBackup` / `decryptBackup` / `restoreBackup` | copy on the server |
| `renderSameMeal` / `makeItems` | repeating a meal; stored items → items |

### Change map

- UI: `index.html` + localized strings + refs/handlers in `script.js`; reuse existing classes.
- Food field: schema, editor, `makeItem`, `sumItems`, persistence; check old data.
- Parser: `splitParts`, `splitPieces`, `namedFood`, `normalizeAmounts`, `splitByAmounts`, `splitJoined`, `splitFragments`,
  `parseQuantity`, `unitOf`, `toGrams`, `applyParse`.
- Search: `SEARCH_TABS`, `QUICK_TABS`, `searchActiveFoods`, `searchFoods`, `resultHtml`,
  `renderSearchResults`, `pickFood`.
- Matching: `parseQuery`, `scoreFood` and the phrase tables of `data.js`; keep the constants of the cloud
  function, so its confidence stays on the scale of the app.
- Cloud: `fetchCloudFood`, `mergeCloudFood`, search trigger, meal trigger;
  preserve one query per request, catalog response, `isConfident`, silent failure.
- Stats: `getRange`, `getBuckets`, chart renderers, `renderStats`.
- Translation: both `data.js` languages; use `data-i18n*`.
- Icons: add `<symbol>` in `sprite.svg`; use `sprite.svg#id`; no inline duplicate paths.

## 19. Verification and Acceptance

Static checks:

```bash
node --check script.js
node --check data.js
git diff --check
```

Autotests: open `tests.html` from a local server (`python3 -m http.server`). Each group loads the app
into a hidden `srcdoc` iframe with in-memory `localStorage`, no service worker or `navigator.storage`, and a
fake `fetch` that answers the cloud food function, the starter foods, the photo recognition and the backup
function from test data. App internals are reached through
`contentWindow.eval`. The summary line says how many tests passed. Add tests for every change in
behavior.

Below the tests a parsing benchmark (`BENCH`) parses phrases as people write and say them and shows the share
parsed right («Разбор без сети: 129 из 137»), the share of each theme and the misses. It is not a pass/fail
test: hard and ambiguous phrases stay on purpose, and a change to the parser should not lower the share.

- Its own foods (`BENCH_FOODS`: 47 RU, 24 EN) with plain sizes replace the starter ones, so the tests and the
  benchmark do not depend on each other.
- 137 phrases in 13 themes: commas and lines, units, number words, speech without commas, «и»/«с»/«+»,
  fractions and percents, cases and typos, periods and capitals, extra words and multipliers, unknown foods,
  names with numbers (RU and EN), English. A written quantity differs from the serving, so a wrong split
  shows.
- As without the network: an unresolved fragment gets no cloud answer and takes its weak match from `WEAK_MATCH`.
- Misses now: «полбанана», «гречка 150 г кофе» (ambiguous), «съел», «выпил», «на завтрак» (extra words lower the
  confidence below `WEAK_MATCH`, as expected: the user is not supposed to type them), «кефир 1% 200 мл», «Pizza, 2
  slices», «2 куска хлеба 8 злаков» (a name in another case). «кофе x2», «eggs x3» stay names on purpose.

Browser smoke test:

1. `python3 -m http.server 8765 --bind 127.0.0.1`
2. Open `index.html` in headless Chrome.
3. Drive a temporary iframe harness through `contentWindow.eval`.
4. Remove the harness and stop the server.

Smoke flows: parse known/unknown foods; create unknown; local/cloud search; save meal; portion
save/delete; product/dish/recipe; recipe yield; stats day/week/month; export/import/reset; RU/EN and
light/dark.

Complete when:

1. Requested behavior works.
2. Existing meal/search/parser flows still work.
3. Local results win before cloud.
4. A cloud food already in the search is skipped (by id); a food of the user almost as good as a cloud answer wins.
5. Unresolved meals remain blocked.
6. Recipe totals use ingredients and yield.
7. Diary/stats totals stay consistent.
8. Photos only go to the recognition function and are never stored.
9. Export/import/reset remain correct.
10. New UI is translated.
11. Static checks and `git diff --check` pass.
12. No unrelated files/behavior changed.

## 20. Configuration

| Setting | Location |
| --- | --- |
| Cloud food endpoint | `CLOUD_FOOD_API_URL` in `script.js` |
| Server copy endpoint | `BACKUP_API_URL` in `script.js` |
| Photo recognition endpoint | `RECOGNIZE_API_URL` in `script.js` |
| Starter foods | `foods/ru.jsonl`, `foods/en.jsonl` |
| Translations/default tags | `data.js` |
| Static cache version | `CODE_VERSION` in `sw.js` |
| PWA metadata/icons | `manifest.webmanifest` |
| Export app ID | `"yamnyam"` |
