// All spice texts, colours and dishes. Change words here, not in script.js.
// The keys (komijn, sumak, ...) must be spelled exactly like the class names
// in Teachable Machine. The class "niets" (nothing) is not a spice.
// color is the colour of the band. The photo of a spice is spices/<key>.webp
//
// For the page of a spice:
// link    the address of the page: "cumin" becomes .../#cumin
// facts   the first one is shown big, on the colour of the spice
// twin    what you could mix it up with
// ink     colour of the text on a dark band. Leave it out for black
// tip     a line above the recipes, only if there is something to say

const NOTHING = "niets";

const SPICES = {
  komijn: {
    name: "Cumin", title: "Cumin",
    color: "#f8b41c",
    taste: "Warm, earthy and a little bitter.",
    use: "Fry 1 teaspoon in oil for 30 seconds, until you smell it. Then add your onions.",
    check: "Earthy, like chilli con carne or falafel",
    link: "cumin",
    about: "The dried fruit of a small plant from the parsley family.",
    facts: [
      ["The ancient Greeks had cumin on the table, like we have pepper.", "It had its own little box. In Morocco you can still find it on the table today."],
      ["An insult for stingy people", "Those same Greeks called a miser a cumin splitter: someone who would even cut a cumin seed in two."],
      ["It went into the grave too", "The Egyptians cooked with cumin, and also used it to preserve their mummies."]
    ],
    part: "A dried fruit, although everyone calls it a seed.",
    origin: "Western and Central Asia. Today India grows about 70% of all cumin.",
    keep: "Whole, in a closed jar, away from light. Grind it just before you cook.",
    twin: "Caraway, which is smaller and darker and smells like rye bread.",
    sources: [["Wikipedia", "https://en.wikipedia.org/wiki/Cumin"], ["Suda On Line", "https://www.cs.uky.edu/~raphael/sol/sol-entries/kappa/2688"]]
  },
  steranijs: {
    name: "Star anise", title: "Star anise",
    color: "#78a3cf",
    taste: "Sweet liquorice.",
    use: "Let 1 star simmer in soup, stew or tea. Take it out before you eat.",
    check: "Sweet, like liquorice",
    link: "star-anise",
    about: "The star-shaped fruit of an evergreen tree.",
    facts: [
      ["Flu medicine started with this star.", "Star anise contains shikimic acid, which is used to make Tamiflu. During the bird flu scare of 2005 there was not enough of it. Now bacteria make a large part."],
      ["Not related to anise", "Anise is a herb, star anise grows on a tree. They taste alike because both contain anethole."],
      ["Count the points", "In Chinese it is called bājiǎo, eight horns. Most stars have six to eight."]
    ],
    part: "A dried fruit, picked just before it is ripe.",
    origin: "South China and the northeast of Vietnam.",
    keep: "Whole, in a closed jar, away from light.",
    twin: "Japanese star anise, which is poisonous. Only cook with stars that are sold as food.",
    sources: [["Wikipedia", "https://en.wikipedia.org/wiki/Illicium_verum"], ["Chemistry World", "https://www.chemistryworld.com/podcasts/shikimic-acid/1010356.article"]]
  },
  sumak: {
    name: "Sumac", title: "Sumac",
    color: "#f7605c",
    taste: "Sour and fruity, a bit like lemon.",
    use: "Crush the berries and sieve out the hard seeds. Sprinkle the red powder on salad, rice or eggs.",
    check: "Hardly any smell, and it leaves dark red crumbs",
    link: "sumac",
    about: "The dried berry of a Mediterranean shrub.",
    facts: [
      ["Europe cooked with sumac long before it had lemons.", "The Romans put it in their dressings, the way we use lemon juice."],
      ["Family of the cashew nut", "Mango and pistachio belong to that family too."],
      ["Its name means red", "The word goes back to Aramaic, a language from the Middle East that is about 3,000 years old."]
    ],
    part: "A dried berry with a hard seed inside.",
    origin: "Southern Europe and western Asia.",
    keep: "Whole, in a closed jar, away from light. Crush only what you need.",
    twin: `<a href="#sichuan-pepper">Green Sichuan pepper</a>. Sumac berries are red and closed, Sichuan husks are green and split open.`,
    sources: [["Wikipedia on sumac", "https://en.wikipedia.org/wiki/Rhus_coriaria"], ["Wikipedia on its family", "https://en.wikipedia.org/wiki/Anacardiaceae"]]
  },
  kardemom: {
    name: "Green cardamom", title: "Cardamom",
    color: "#bdd855",
    taste: "Fresh and sweet, with something of mint.",
    use: "Crush 2 pods with the flat side of a knife and cook them along with rice, tea or curry.",
    check: "Fresh, a bit like mint or eucalyptus",
    link: "cardamom",
    about: "The dried pod of a plant from the ginger family.",
    facts: [
      ["Only saffron and vanilla cost more.", "Cardamom is the third most expensive spice in the world. Luckily 2 pods are enough for a pan of rice."],
      ["Grown in Guatemala, eaten elsewhere", "A German planter took it there in 1914. The country sells almost its whole harvest abroad, because few people there like the taste."],
      ["Scandinavia bakes with it", "Swedes, Norwegians and Finns put it in their sweet buns."]
    ],
    part: "A dried pod with small black seeds inside.",
    origin: "India. Now Indonesia and Guatemala grow a lot of it too.",
    keep: "In the pod. Loose seeds quickly lose their taste.",
    twin: "Black cardamom, which is bigger and brown and tastes of smoke.",
    sources: [["Wikipedia", "https://en.wikipedia.org/wiki/Cardamom"], ["Saveur", "https://www.saveur.com/cardamom-trade-in-guatemala"], ["Discover", "https://www.discovermagazine.com/health/cardamom"]]
  },
  kruidnagel: {
    name: "Cloves", title: "Cloves",
    color: "#ad9ee5",
    taste: "Sweet, sharp and very strong.",
    use: "Use 2 or 3, no more. Push them into an onion so you can find them again.",
    check: "Sweet and sharp, like mulled wine",
    link: "cloves",
    about: "The dried flower bud of a tropical tree.",
    facts: [
      ["A clove is a flower that never got to open.", "The buds are picked when they turn bright red. Look closely: the little ball on top is the closed flower."],
      ["Named after a nail", "Clove comes from clavus, Latin for nail. In Dutch it is still a kruidnagel, a spice nail."],
      ["Trees were burned to keep it expensive", "In the 1600s the Dutch East India Company sent soldiers to burn the clove trees it did not control."]
    ],
    part: "A dried flower bud.",
    origin: "The Maluku Islands in Indonesia.",
    keep: "Whole, in a closed jar, away from light.",
    twin: "Allspice, which smells almost the same but is a round berry.",
    sources: [["Wikipedia", "https://en.wikipedia.org/wiki/Clove"], ["JSTOR Daily", "https://daily.jstor.org/cloves-the-spice-that-enriched-empires/"]]
  },
  sichuan: {
    name: "Green Sichuan pepper", title: "Sichuan",
    color: "#154a36",
    taste: "Lime peel, and it makes your lips tingle.",
    use: "Toast 1 teaspoon in a dry pan, crush it and sprinkle it on at the end. Throw away the black seeds.",
    check: "Strong citrus, like lime peel",
    link: "sichuan-pepper",
    ink: "#fff",
    about: "The dried husk of a small fruit from the citrus family.",
    facts: [
      ["It feels like your lips tremble 50 times a second.", "Scientists in London measured it. Your lips stay still, but the nerves that feel vibration think they are moving."],
      ["Not a pepper at all", "It is not related to black pepper or chilli. Its family is citrus, and you can smell that."],
      ["Forbidden in America", "From 1968 to 2005 you could not import it into the United States. It could carry a disease that kills citrus trees."]
    ],
    part: "A dried husk. The black seed inside is thrown away.",
    origin: "China and other parts of East Asia.",
    keep: "Whole, in a closed jar, away from light. Once ground it fades within months.",
    twin: `<a href="#sumac">Sumac</a>. Sichuan husks are green and split open, sumac berries are red and closed.`,
    tip: "Most recipes ask for red Sichuan pepper. Green works too, but it is stronger, so use a little less.",
    sources: [["Wikipedia", "https://en.wikipedia.org/wiki/Sichuan_pepper"], ["Royal Society", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3779329"], ["The Woks of Life", "https://thewoksoflife.com/green-sichuan-peppercorns/"]]
  }
};

// next: the recipe of a famous cook to try after this one. Spelled exactly like the name in RECIPES
const DISHES = [
  { name: "Crispy cumin potatoes", needs: ["komijn"], next: "Aloo gobi",
    how: "Toss potato cubes with oil, salt and 2 teaspoons of cumin. 35 minutes in the oven at 200\u00a0°C." },
  { name: "Pink sumac onions", needs: ["sumak"], next: "Chicken musakhan",
    how: "Slice a red onion very thin. Rub in salt and sumac powder, wait 10 minutes. Good on any wrap." },
  { name: "Tingling noodles", needs: ["sichuan"], next: "Dan dan noodles",
    how: "Pour hot oil over crushed Sichuan pepper, garlic and chilli flakes. Add soy sauce and noodles." },
  { name: "Chickpeas with yoghurt", needs: ["komijn", "sumak"], next: "Fennel and feta salad with sumac",
    how: "Fry a tin of chickpeas with cumin until they crackle. Serve on yoghurt, sumac on top." },
  { name: "Fragrant rice", needs: ["komijn", "kardemom", "kruidnagel"], next: "Chicken with caramelized onion and cardamom rice",
    how: "Fry cumin, 2 cardamom pods and 2 cloves in butter. Add the rice, then water, and cook as usual." },
  { name: "Masala chai", needs: ["kardemom", "kruidnagel", "steranijs"], next: "Banana and cardamom buns",
    how: "Simmer 3 cardamom pods, 2 cloves and 1 star in water with black tea. Add milk and sugar." },
  { name: "Sticky soy tofu or chicken", needs: ["steranijs", "kruidnagel", "sichuan"], next: "Gong bao chicken",
    how: "Simmer in soy sauce, sugar and water with 1 star and 2 cloves. Finish with crushed Sichuan pepper." }
];

// Recipes on other websites. A recipe is on the page of every spice in its list.
// Put the most important spice first
const RECIPES = [
  { name: "Fennel and feta salad with sumac", cook: "Yotam Ottolenghi and Sami Tamimi", spices: ["sumak"],
    url: "https://thehappyfoodie.co.uk/recipes/fennel-and-feta-with-pomegranate-seeds-and-sumac/" },
  { name: "Roast chicken with sumac, za’atar and lemon", cook: "Yotam Ottolenghi and Sami Tamimi", spices: ["sumak"],
    url: "https://splendidtable.org/recipes/roast-chicken-with-sumac-zaatar-and-lemon" },
  { name: "Chicken musakhan", cook: "Sami Tamimi and Tara Wigley", spices: ["sumak", "komijn"],
    url: "https://thehappyfoodie.co.uk/recipes/chicken-musakhan/" },
  { name: "Masoor dal", cook: "Madhur Jaffrey", spices: ["komijn"],
    url: "https://thehappyfoodie.co.uk/recipes/masoor-dal/" },
  { name: "Aloo gobi", cook: "Madhur Jaffrey", spices: ["komijn"],
    url: "https://thehappyfoodie.co.uk/recipes/cauliflower-with-potatoes-aloo-gobi-gurbax-kaur-bradford/" },
  { name: "Thai noodles with cinnamon and prawns", cook: "Nigella Lawson", spices: ["steranijs"],
    url: "https://www.nigella.com/recipes/thai-noodles-with-cinnamon-and-prawns" },
  { name: "Plum and rhubarb cobbler with star anise", cook: "Yotam Ottolenghi", spices: ["steranijs"],
    url: "https://ottolenghi.co.uk/pages/recipes/plum-rhubarb-cobbler-star-anise" },
  { name: "Gujarati dal with peanuts and star anise", cook: "Meera Sodha", spices: ["steranijs", "komijn", "kruidnagel"],
    url: "https://thehappyfoodie.co.uk/recipes/gujarati-dal-with-peanuts-plus-star-anise/" },
  { name: "Chicken with caramelized onion and cardamom rice", cook: "Yotam Ottolenghi and Sami Tamimi", spices: ["kardemom", "kruidnagel"],
    url: "https://thehappyfoodie.co.uk/recipes/chicken-with-caramelized-onion-and-cardamom-rice/" },
  { name: "Banana and cardamom buns", cook: "Meera Sodha", spices: ["kardemom"],
    url: "https://thehappyfoodie.co.uk/recipes/banana-and-cardamom-buns/" },
  { name: "Cardamom milk traybake", cook: "Nadiya Hussain", spices: ["kardemom"],
    url: "https://thehappyfoodie.co.uk/recipes/nadiya-hussains-cardamom-milk-traybake/" },
  { name: "Sticky pumpkin-chestnut gingerbread", cook: "Claire Saffitz", spices: ["kruidnagel"],
    url: "https://wwd.com/eye/lifestyle/claire-saffitz-recipe-sticky-pumpkin-chestnut-gingerbread-dessert-1235448213/" },
  { name: "Caramelized honey pumpkin pie", cook: "Claire Saffitz", spices: ["kruidnagel"],
    url: "https://www.finedininglovers.com/explore/recipes/caramelized-honey-pumpkin-pie-claire-saffitz" },
  { name: "Dan dan noodles", cook: "J. Kenji López-Alt", spices: ["sichuan"],
    url: "https://www.nigella.com/recipes/guests/j-kenji-lopez-alts-dan-dan-noodles" },
  { name: "Mapo tofu", cook: "J. Kenji López-Alt", spices: ["sichuan"],
    url: "https://www.splendidtable.org/story/2022/05/20/mapo-tofu" },
  { name: "Gong bao chicken", cook: "Fuchsia Dunlop", spices: ["sichuan"],
    url: "https://www.splendidtable.org/story/2015/02/13/gong-bao-chicken-with-peanuts" }
];
