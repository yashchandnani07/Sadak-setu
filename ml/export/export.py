"""Turns a trained YOLO .pt file into the small .onnx file the phone uses.

    pip install -r ml/export/requirements.txt
    python ml/export/export.py YOLOv8_Small_RDD.pt --photos some/road/photos

Opening a .pt file can run code. Only use one from a source you trust.
"""
import argparse
import shutil
import tempfile
from pathlib import Path

import numpy as np
import onnxruntime as ort
from onnxruntime.quantization import CalibrationDataReader, QuantFormat, QuantType, quantize_static
from onnxruntime.quantization.shape_inference import quant_pre_process
from PIL import Image
from ultralytics import YOLO

MODELS = Path(__file__).resolve().parents[2] / "apps/web/public/models"


def letterbox(photo: Path, size: int) -> np.ndarray:
    """Same as the phone: scale to fit, centre, pad with grey, 0 to 1, red-green-blue planes."""
    image = Image.open(photo).convert("RGB")
    scale = size / max(image.size)
    fitted = image.resize((round(image.width * scale), round(image.height * scale)), Image.BILINEAR)
    square = Image.new("RGB", (size, size), (114, 114, 114))
    square.paste(fitted, ((size - fitted.width) // 2, (size - fitted.height) // 2))
    return (np.asarray(square, np.float32) / 255).transpose(2, 0, 1)[None]


class Photos(CalibrationDataReader):
    def __init__(self, photos: list[Path], size: int):
        self.inputs = ({"images": letterbox(p, size)} for p in photos)

    def get_next(self):
        return next(self.inputs, None)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("weights", type=Path)
    parser.add_argument("--photos", type=Path, required=True, help="folder of road photos, used to set number ranges")
    parser.add_argument("--size", type=int, default=416, help="model input in pixels, a multiple of 32")
    parser.add_argument("--out", type=Path, default=MODELS / "road-damage-v1.onnx")
    args = parser.parse_args()

    photos = sorted(p for p in args.photos.rglob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".png"})
    if len(photos) < 10:
        raise SystemExit("Need at least 10 road photos")

    with tempfile.TemporaryDirectory() as tmp:
        weights = Path(tmp) / "model.pt"  # Ultralytics writes next to the weights.
        shutil.copy(args.weights, weights)
        full = YOLO(weights).export(format="onnx", imgsz=args.size, opset=17, simplify=True)
        ready = Path(tmp) / "ready.onnx"
        quant_pre_process(full, ready)
        # Only the convolutions become 8-bit. They hold nearly all the size, and the box maths stays exact.
        quantize_static(
            ready, args.out, Photos(photos, args.size), quant_format=QuantFormat.QDQ, per_channel=True,
            op_types_to_quantize=["Conv"], activation_type=QuantType.QUInt8, weight_type=QuantType.QInt8,
        )
        compare(full, args.out, photos, args.size)
    print(f"{args.out}: {args.out.stat().st_size / 2**20:.1f} MB")


def compare(full: str, small: Path, photos: list[Path], size: int) -> None:
    """Shows how far shrinking moved the scores. This is NOT accuracy; ml/evaluation measures that."""
    sessions = [ort.InferenceSession(str(m), providers=["CPUExecutionProvider"]) for m in (full, small)]
    scores = [[s.run(None, {"images": letterbox(p, size)})[0][0, 4:].max(axis=1) for p in photos] for s in sessions]
    gap = np.abs(np.array(scores[0]) - np.array(scores[1]))
    print(f"Best score per class, full model against small one: average gap {gap.mean():.3f}, worst {gap.max():.3f}")


if __name__ == "__main__":
    main()
