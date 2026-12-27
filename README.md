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

**Training data:** about 336 own photos per class, taken with two cameras (a smartphone and a Panasonic LX3 compact camera):

| Setting | Photos per class |
|---|---|
| White background, LED light dome with changing light angles | 124 (62 per camera) |
| Black background, in a pile | 30 (15 per camera) |
| Black background, individual pieces | 12 |
| In a hand | 70 (35 left, 35 right) |
| Kitchen context | 100 |

Two cameras, different backgrounds and changing light help the model learn the spice itself instead of one specific photo setup.

## 4. Known Limitations

- In my own check with 16 photos, an earlier version of the model named 15 correctly. For the other one it hesitated between star anise and cloves, with the right answer among them.

## 5. Screenshot / GIF

<img width="300" alt="image" src="https://github.com/user-attachments/assets/42fcad5f-3079-4530-a687-ca3ebe62ef9d" />
<img width="300" alt="image" src="https://github.com/user-attachments/assets/91031b8f-b5c7-4de6-b7a2-7f952ae4846a" />



## 6. Live Demo (GitHub Pages)

**Live link:** https://mm3489.github.io/spice-recognizer/

Open the link on a phone in Safari or Chrome, tap Start and allow camera access.

## 7. Feedback & Iteration

- **Who I tested with:** Myself, a fellow student and a family member, each on their own phone.
- **What I was checking (hypothesis):** Whether the model still recognises the spices outside my own photo setup: on different backgrounds, in different lighting, on different phones, and with spices from different households. I also checked whether the scanner takes enough time before it names a spice.
- **What I learned:** Different backgrounds worked well from the start. Cardamom, Sichuan pepper, cloves and star anise were sometimes mixed up. The scanner also gave an answer too quickly.
- **What I changed as a result:** I added about 120 extra photos per class and retrained the model, which solved the mix-ups in my tests. The model now also has to be at least 80% sure for 3 seconds instead of 1.2. If it still doubts after 7 seconds (was 3.5), the user chooses between the likely spices ([commit](https://github.com/MM3489/spice-recognizer/commit/4997747e5c18c3d9936e209428799639dcfca11f)).

## 8. Development Notes

**How it was made:** The code was written by an LLM (Claude), which also tested it in a desktop browser. I set the challenge, collected the photos, trained the model, directed the design, uploaded the files and tested the page on several phones.

**Choices and changes along the way:**

- I started with ten spices in mind, but reduced this to six to keep the dataset feasible. Black pepper was dropped because most people already recognise it.
- I retrained the model and replaced it on this page several times.
- Phones now use the rear camera instead of the selfie camera.
- An early design with large 3D models felt too busy. I asked for a calmer page with more empty space.
- If the model keeps doubting, the page does not guess. It shows the likely spices and lets the user choose.

