# Machine learning

- `export/` (issue #4, Tanmay): turns a trained model into the `.onnx` file the phone uses.
- `evaluation/` (issue #9, Siddhesh): measures how often the model is right.

Dear Gormint, our reference project, has **no trained model**. Its jolt detector is a rule, and we already ported it.
The camera model comes from a public YOLO trained on road damage photos, so nobody has to train anything for Round 2.

Use a virtual environment: `python3 -m venv .venv && source .venv/bin/activate`.
Only load `.pt` files from sources you trust: opening one can run code. `.onnx` files are safer.
