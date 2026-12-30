"""Exports the trained model to a float16 LiteRT (.tflite) file + model_card.json (task 4B.3).

The .tflite is checked against the Keras model on real test images before it is written.
Upload both files as a GitHub Release asset; the AI service downloads them at build time
(apps/ai/scripts/fetch_model.py).

    python ml/export_tflite.py --model runs/v1/best.keras --data data/v1 --version 1 \
        --metrics runs/v1/metrics.json --out dist/
"""

import argparse
import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
import tensorflow as tf
from ai_edge_litert.interpreter import Interpreter
from sklearn.metrics import classification_report, confusion_matrix

from common import CLASSES, IMAGE_SIZE
from dataset_gate import validate_release_dataset, validate_smoke_dataset


def held_out_predictions(model, tflite: bytes, data: Path):
    test = tf.keras.utils.image_dataset_from_directory(
        data / "test",
        labels="inferred",
        label_mode="int",
        class_names=CLASSES,
        image_size=(IMAGE_SIZE, IMAGE_SIZE),
        batch_size=16,
        shuffle=False,
    )
    interpreter = Interpreter(model_content=tflite)
    interpreter.allocate_tensors()
    inp, out = interpreter.get_input_details()[0], interpreter.get_output_details()[0]
    actual, keras, lite = [], [], []
    for batch, labels in test:
        images = batch.numpy().astype(np.float32)
        actual.extend(labels.numpy())
        keras.extend(np.argmax(model.predict(images, verbose=0), axis=1))
        for image in images:
            interpreter.set_tensor(inp["index"], image[None, ...])
            interpreter.invoke()
            lite.append(int(np.argmax(interpreter.get_tensor(out["index"])[0])))
    return np.asarray(actual), np.asarray(keras), np.asarray(lite)


def main() -> None:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("--model", type=Path, required=True)
    ap.add_argument("--data", type=Path, required=True)
    ap.add_argument("--version", type=int, required=True)
    ap.add_argument("--metrics", type=Path, help="metrics.json from evaluate.py")
    ap.add_argument("--dataset-manifest", type=Path, help="defaults to <data>/manifest.json")
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--smoke-test", action="store_true", help="version 0 test-only export")
    args = ap.parse_args()
    if args.smoke_test != (args.version == 0):
        ap.error("Version 0 is reserved for explicit smoke tests")
    if args.smoke_test:
        validate_smoke_dataset(args.data)
    else:
        validate_release_dataset(args.data)

    model = tf.keras.models.load_model(args.model)
    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    converter.optimizations = [tf.lite.Optimize.DEFAULT]
    converter.target_spec.supported_types = [tf.float16]  # ~half the size, tiny accuracy cost
    tflite = converter.convert()

    # Verify the complete held-out split before writing any release artifact.
    actual, keras_pred, lite_pred = held_out_predictions(model, tflite, args.data)
    agreement = float(np.mean(lite_pred == keras_pred))
    keras_accuracy = float(np.mean(keras_pred == actual))
    lite_accuracy = float(np.mean(lite_pred == actual))
    labels = list(range(len(CLASSES)))
    report = classification_report(
        actual,
        lite_pred,
        labels=labels,
        target_names=CLASSES,
        output_dict=True,
        zero_division=0,
    )
    if agreement < 0.95:
        raise SystemExit(f"tflite disagrees with keras on {1 - agreement:.0%} of held-out images")
    if not args.smoke_test and min(keras_accuracy, lite_accuracy) < 0.87:
        raise SystemExit("Keras and LiteRT must both meet 87% held-out accuracy")
    if args.metrics:
        metrics = json.loads(args.metrics.read_text())
        if (
            metrics.get("testImages") != len(actual)
            or abs(metrics["accuracy"] - keras_accuracy) > 1e-6
            or metrics.get("smokeTest", False) != args.smoke_test
        ):
            raise SystemExit("Evaluation metrics do not match this model and held-out split")

    name = f"civic_cnn_v{args.version}"
    manifest_path = args.dataset_manifest or args.data / "manifest.json"
    manifest_bytes = manifest_path.read_bytes()
    if manifest_bytes != (args.data / "manifest.json").read_bytes():
        raise SystemExit("Model card manifest does not match the evaluated dataset")
    manifest = json.loads(manifest_bytes)
    card = {
        "modelVersion": name,
        "classes": CLASSES,
        "input": {"size": IMAGE_SIZE, "channels": 3, "format": "rgb_0_255"},
        "architecture": "MobileNetV2 + Dense(256)-Dropout(0.4)-Dense(128)-Dropout(0.3)-Dense(7)",
        "quantization": "float16",
        "accuracy": lite_accuracy,
        "kerasAccuracy": keras_accuracy,
        "perClassF1": {c: report[c]["f1-score"] for c in CLASSES},
        "perClass": {c: report[c] for c in CLASSES},
        "confusionMatrix": {
            "labels": CLASSES,
            "rows": confusion_matrix(actual, lite_pred, labels=labels).tolist(),
        },
        "testImages": int(len(actual)),
        "smokeTest": args.smoke_test,
        "datasetVersion": manifest.get("datasetVersion"),
        "datasetManifestSha256": hashlib.sha256(manifest_bytes).hexdigest(),
        "modelSha256": hashlib.sha256(tflite).hexdigest(),
        "tfliteKerasAgreement": agreement,
        "sizeBytes": len(tflite),
        "exportedAt": datetime.now(UTC).isoformat(),
    }
    args.out.mkdir(parents=True, exist_ok=True)
    path = args.out / f"{name}.tflite"
    path.write_bytes(tflite)
    (args.out / "model_card.json").write_text(json.dumps(card, indent=2), encoding="utf-8")
    print(f"wrote {path} ({len(tflite) / 1e6:.1f} MB), agreement {agreement:.0%}")


if __name__ == "__main__":
    main()
