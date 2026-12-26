// All spice texts, colours and dishes. Change words here, not in script.js.
// The keys (komijn, sumak, ...) must be spelled exactly like the class names
// in Teachable Machine. The class "niets" (nothing) is not a spice.
// color is the colour of the band. The photo of a spice is spices/<key>.webp

const NOTHING = "niets";

const SPICES = {
  komijn: {
    name: "Cumin", title: "Cumin",
    color: "#f8b41c",
    taste: "Warm, earthy and a little bitter.",
    use: "Fry 1 teaspoon in oil for 30 seconds, until you smell it. Then add your onions.",
    check: "Earthy, like chili con carne or falafel"
  },
  steranijs: {
    name: "Star anise", title: "Star anise",
    color: "#78a3cf",
    taste: "Sweet liquorice.",
    use: "Let 1 star simmer in soup, stew or tea. Take it out before you eat.",
    check: "Sweet, like liquorice"
  },
  sumak: {
    name: "Sumac", title: "Sumac",
    color: "#f7605c",
    taste: "Sour and fruity, a bit like lemon.",
    use: "Crush the berries and sieve out the hard seeds. Sprinkle the red powder on salad, rice or eggs.",
    check: "Hardly any smell, and it leaves dark red crumbs"
  },
  kardemom: {
    name: "Green cardamom", title: "Cardamom",
    color: "#bdd855",
    taste: "Fresh and sweet, with something of mint.",
    use: "Crush 2 pods with the flat side of a knife and cook them along with rice, tea or curry.",
    check: "Fresh, a bit like mint or eucalyptus"
  },
  kruidnagel: {
    name: "Cloves", title: "Cloves",
    color: "#ad9ee5",
    taste: "Sweet, sharp and very strong.",
    use: "Use 2 or 3, no more. Push them into an onion so you can find them again.",
    check: "Sweet and sharp, like mulled wine"
  },
  sichuan: {
    name: "Green Sichuan pepper", title: "Sichuan",
    color: "#154a36",
    taste: "Lime peel, and it makes your lips tingle.",
    use: "Toast 1 teaspoon in a dry pan, crush it and sprinkle it on at the end. Throw away the black seeds.",
    check: "Strong citrus, like lime peel"
  }
};

const DISHES = [
  { name: "Crispy cumin potatoes", needs: ["komijn"],
    how: "Toss potato cubes with oil, salt and 2 teaspoons of cumin. 35 minutes in the oven at 200 °C." },
  { name: "Pink sumac onions", needs: ["sumak"],
    how: "Slice a red onion very thin. Rub in salt and sumac powder, wait 10 minutes. Good on any wrap." },
  { name: "Tingling noodles", needs: ["sichuan"],
    how: "Pour hot oil over crushed Sichuan pepper, garlic and chili flakes. Add soy sauce and noodles." },
  { name: "Chickpeas with yoghurt", needs: ["komijn", "sumak"],
    how: "Fry a tin of chickpeas with cumin until they crackle. Serve on yoghurt, sumac on top." },
  { name: "Fragrant rice", needs: ["komijn", "kardemom", "kruidnagel"],
    how: "Fry cumin, 2 cardamom pods and 2 cloves in butter. Add the rice, then water, and cook as usual." },
  { name: "Masala chai", needs: ["kardemom", "kruidnagel", "steranijs"],
    how: "Simmer 3 cardamom pods, 2 cloves and 1 star in water with black tea. Add milk and sugar." },
  { name: "Sticky soy tofu or chicken", needs: ["steranijs", "kruidnagel", "sichuan"],
    how: "Simmer in soy sauce, sugar and water with 1 star and 2 cloves. Finish with crushed Sichuan pepper." }
];
