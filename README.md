# Spice Recognizer

> Fundamentals Pipeline assignment — Technology-Driven Design, University of Antwerp

Point your phone at a whole spice and find out what it is.

## 1. Component / Challenge Chosen

Students who are just starting to cook often end up with whole spices they cannot name: a gift, a leftover from a roommate, or a jar without a label. This tool helps them identify a spice at the moment they need it, in their own kitchen, with only their phone.

The model recognises six whole spices: cumin, star anise, sumak berries, green cardamom, cloves and green Sichuan pepper. A seventh class, "nothing", covers an empty background, so the model is not forced to name a spice when there is none.

The main difficulty is that some spices look alike. Whole sumak berries and green Sichuan pepper are both small and round, which makes them the hardest pair to tell apart.

## 2. Model Type

- [x] Teachable Machine (image classification)

## 3. Model Files / API Details

- Model files location: `/model` (`model.json`, `metadata.json`, `weights.bin`)
- Class labels (in Dutch): `komijn`, `steranijs`, `sumak`, `kardemom`, `niets`, `kruidnagel`, `sichuan`
- Input size: 224 × 224 pixels
- The model runs in the browser. Camera images are not uploaded.

**Training data:** **Training data:** about 336 own photos per class, taken with two cameras (a smartphone and a Panasonic LX3 compact camera):

| Setting | Photos per class |
|---|---|
| White background, LED light dome with changing light angles | 124 (62 per camera) |
| Black background, in a pile | 30 (15 per camera) |
| Black background, individual pieces | 12 |
| In a hand | 70 (35 left, 35 right) |
| Kitchen context | 100 |

Two cameras, different backgrounds and changing light help the model learn the spice itself instead of one specific photo setup.

## 4. Known Limitations

- Sumak berries and green Sichuan pepper look alike and may be confused.
- The model only knows these six spices. Any other spice will still be matched to one of the seven classes.
- It is trained on whole spices, not on ground spices.
- Results may vary with lighting, background and phone camera.
- [TODO: add what you noticed in your own tests]

## 5. Screenshot / GIF

[TODO: add a screenshot or GIF of the app]

## 6. Live Demo (GitHub Pages)

**Live link:** https://mm3489.github.io/spice-recognizer/

Open the link on a phone in Safari or Chrome, tap Start and allow camera access.

## 7. Feedback & Iteration

- **Who I tested with:** [TODO, no names]
- **What I was checking (hypothesis):** [TODO]
- **What I learned:** [TODO]
- **What I changed as a result:** [TODO, link the commits]

## 8. Development Notes

The code was written with help from an LLM (Claude). I copied, tested and corrected it myself.

- Changed the camera setting so phones use the rear camera instead of the selfie camera.
- # Spice Recognizer

> Fundamentals Pipeline assignment — Technology-Driven Design, University of Antwerp

Point your phone at a whole spice and find out what it is.

## 1. Component / Challenge Chosen

Students who are just starting to cook often end up with whole spices they cannot name: a gift, a leftover from a roommate, or a jar without a label. This tool helps them identify a spice at the moment they need it, in their own kitchen, with only their phone.

The model recognises six whole spices: cumin, star anise, sumak berries, green cardamom, cloves and green Sichuan pepper. A seventh class, "nothing", covers an empty background, so the model is not forced to name a spice when there is none.

The main difficulty is that some spices look alike. Whole sumak berries and green Sichuan pepper are both small and round, which makes them the hardest pair to tell apart.

## 2. Model Type

- [x] Teachable Machine (image classification)

## 3. Model Files / API Details

- Model files location: `/model` (`model.json`, `metadata.json`, `weights.bin`)
- Class labels (in Dutch): `komijn`, `steranijs`, `sumak`, `kardemom`, `niets`, `kruidnagel`, `sichuan`
- Input size: 224 × 224 pixels
- The model runs in the browser. Camera images are not uploaded.

**Training data:** **Training data:** about 336 own photos per class, taken with two cameras (a smartphone and a Panasonic LX3 compact camera):

| Setting | Photos per class |
|---|---|
| White background, LED light dome with changing light angles | 124 (62 per camera) |
| Black background, in a pile | 30 (15 per camera) |
| Black background, individual pieces | 12 |
| In a hand | 70 (35 left, 35 right) |
| Kitchen context | 100 |

Two cameras, different backgrounds and changing light help the model learn the spice itself instead of one specific photo setup.

## 4. Known Limitations

- Sumak berries and green Sichuan pepper look alike and may be confused.
- The model only knows these six spices. Any other spice will still be matched to one of the seven classes.
- It is trained on whole spices, not on ground spices.
- Results may vary with lighting, background and phone camera.
- [TODO: add what you noticed in your own tests]

## 5. Screenshot / GIF

[TODO: add a screenshot or GIF of the app]

## 6. Live Demo (GitHub Pages)

**Live link:** https://mm3489.github.io/spice-recognizer/

Open the link on a phone in Safari or Chrome, tap Start and allow camera access.

## 7. Feedback & Iteration

- **Who I tested with:** [TODO, no names]
- **What I was checking (hypothesis):** [TODO]
- **What I learned:** [TODO]
- **What I changed as a result:** [TODO, link the commits]

## 8. Development Notes

The code was written with help from an LLM (Claude). I copied, tested and corrected it myself.

- Changed the camera setting so phones use the rear camera instead of the selfie camera.
- I started with ten spices in mind, but reduced this to six to keep the dataset feasible. Black pepper was dropped because most people already recognise it.
