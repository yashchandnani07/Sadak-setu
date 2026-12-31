# Pothole model

`road-damage-v1.onnx` finds potholes and cracks. It runs on the phone. `model.json` says where it came from.

To change it, run `ml/export/export.py`, then update `model.json`. **Give the new file a new name** (`-v2`):
phones keep the file they downloaded, so a new model with the old name would never reach them.
