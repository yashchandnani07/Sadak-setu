# Making the phone model

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r ml/export/requirements.txt
python ml/export/export.py YOLOv8_Small_RDD.pt --photos folder/of/road/photos
```

`YOLOv8_Small_RDD.pt` is in [oracl4/RoadDamageDetection](https://github.com/oracl4/RoadDamageDetection) under `models/`.
Opening a `.pt` file can run code, so only use one you trust.

## What we chose, and why

**8-bit numbers.** The model shrinks from 42.5 MB to 11 MB, so it fits the 15 MB limit. On the photos below it did about as well
as the full model (71 and 73 marked potholes boxed).

**416 px input.** Smaller is faster, but misses more potholes. Use `--size 320` if a phone is slower than one second per photo.

**0.25 minimum confidence.** Lower finds more potholes, and also more false ones.

## What it can and cannot do

We counted photos in public sets, with the model at 416 px and 0.25:

| Photos | Result |
| --- | --- |
| 191 pothole photos, mostly close up ([source](https://github.com/biodatlab/learnai-potholes-detection)) | A box on a marked pothole in 71, any pothole box in 90 |
| 204 web photos about potholes in Bengaluru ([source](https://github.com/shanmukalahari/POTHOLE-DATASET)) | Any pothole box in 86. Not checked if the box is in the right place |
| 42 photos labelled as plain road ([source](https://github.com/anantSinghCross/pothole-detection-system-using-convolution-neural-networks)) | A false pothole box in 4 |

It was trained on photos taken from vehicles. It often misses potholes that fill the photo or are full of water.
We chose 0.25 after looking at these same photos, so expect a little worse on new ones. `ml/evaluation` holds the proper test.
