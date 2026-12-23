"""
PatchCore anomaly detection inference class â anomalib 0.7.0 backend.

Model   : PatchCore + ResNet50  (layer2 + layer3)
Input   : 320 x 320
Trained : anomalib 0.7.0 / Python 3.8
AUROC   : 0.9923  |  BEND recall 100%  |  GOOD acc 91.9%  |  threshold 0.48

Usage:
    detector = PatchCoreDetector()
    detector.load_model("path/to/model.ckpt")

    score, is_anomaly = detector.predict([bgr_image])[0]
    result_img = detector.draw_result(bgr_image, score, is_anomaly)
"""

import enum
import os
import tempfile
import cv2
import torch
import pytorch_lightning as pl
from pathlib import Path
import time
import numpy as np
from PIL import Image
import matplotlib.pyplot as plt
import matplotlib.cm as cm

# ââ PrecisionType stub ââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
# anomalib checkpoints pickle PrecisionType; this stub lets torch.load
# deserialize them even when the anomalib version differs or is absent.
try:
    from anomalib import PrecisionType
except (ImportError, AttributeError):

    class PrecisionType(str, enum.Enum):
        FULL = "32"
        HALF = "16"
        BF16 = "bf16"
        FLOAT32 = "float32"
        FLOAT16 = "float16"
        BFLOAT16 = "bfloat16"
        DOUBLE = "64"
        FLOAT64 = "float64"
        INT8 = "int8"

    import anomalib as _anomalib

    _anomalib.PrecisionType = PrecisionType

if hasattr(torch.serialization, "add_safe_globals"):
    torch.serialization.add_safe_globals([PrecisionType])

# ââ anomalib imports ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
from anomalib.data.inference import InferenceDataset
from anomalib.data.task_type import TaskType
from anomalib.models import Patchcore
from anomalib.post_processing import NormalizationMethod, ThresholdMethod
from anomalib.utils.callbacks.metrics_configuration import MetricsConfigurationCallback
from anomalib.utils.callbacks.min_max_normalization import MinMaxNormalizationCallback
from anomalib.utils.callbacks.post_processing_configuration import (
    PostProcessingConfigurationCallback,
)
from datetime import datetime

# ââ Constants âââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
DEFAULT_IMAGE_SIZE = (320,320)
_HERE = Path(__file__).parent


class PatchCoreDetector:
    """f
    PatchCore anomaly detector â ResNet50 backbone, anomalib 0.7.0 backend.

    Uses anomalib's Trainer.predict() for correct score normalisation.
    Accepts BGR images (OpenCV format), returns (score, is_anomaly) tuples.

    Backbone : resnet50
    Layers   : layer2 + layer3
    Backend  : anomalib 0.7.0  (MinMaxNormalisationCallback)
    """

    def __init__(self):
        self.model_path = None
        self.threshold = 0.48
        self._model = None
        self._trainer = None
        self._img_size = DEFAULT_IMAGE_SIZE
        self.varient_name = "default"

    # ââ Load ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

    def load_model(self, ckpt_path, conf=None, imgsz=None):
        """
        Initialise PatchCore model and trainer from an anomalib 0.7.0 checkpoint.

        Args:
            ckpt_path (str)        : Path to .ckpt file.
            conf      (float|None) : Override decision threshold (default 0.48).
            imgsz     (tuple|None) : (H, W) resize. Default: (320, 320).
        """
        self.model_path = str(ckpt_path)
        
        if isinstance(imgsz ,int):
            self._img_size = (imgsz,imgsz)
        else:
            self._img_size = tuple(map(int, imgsz.strip("()").split(",")))
        print(f"imgsz is {self._img_size}")
        if conf is not None:
            self.threshold = float(conf)

        self._model = Patchcore.load_from_checkpoint(
            ckpt_path,
            input_size=self._img_size,
            backbone="resnet50",
            layers=["layer2", "layer3"],
            pre_trained=True,
            coreset_sampling_ratio=0.1,
            num_neighbors=5,
        )

        callbacks = [
            PostProcessingConfigurationCallback(
                normalization_method=NormalizationMethod.MIN_MAX,
                threshold_method=ThresholdMethod.ADAPTIVE,
            ),
            MetricsConfigurationCallback(
                task=TaskType.CLASSIFICATION,
                image_metrics=["AUROC", "F1Score"],
                pixel_metrics=None,
            ),
            MinMaxNormalizationCallback(),
        ]

        self._trainer = pl.Trainer(
            accelerator="cuda",
            callbacks=callbacks,
            logger=False,
            enable_progress_bar=False,
        )
        self._model.eval()
        self._model.cuda()

        dummy = np.zeros(
            (self._img_size[0], self._img_size[1], 3),
            dtype=np.uint8
            )

        print("Running warmup inference...")
        self.predict([dummy])
        print("Warmup completed.")
        print(f"Loaded checkpoint  : {ckpt_path}")
        print(f"Image size         : {self._img_size}")
        print(f"Threshold          : {self.threshold:.4f}")
        

    def unload_model(self):
        """Free GPU / CPU memory."""
        self._model = None
        self._trainer = None
        torch.cuda.empty_cache()
        print("Model unloaded.")

    # ââ Inference âââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

    def predict(self, images, **kwargs):
        """
        Run PatchCore on a list of BGR images.

        Saves images to a temp directory, runs anomalib inference, then cleans up.

        Args:
            images (list[ndarray]): List of BGR images (H, W, 3).

        Returns:
            list of (score: float, is_anomaly: bool)
        """
        assert self._trainer is not None, "Call load_model() first."
        part_box = kwargs.get("part_box", [0, 0, 0, 0])

        with tempfile.TemporaryDirectory() as tmpdir:
            # Write images with zero-padded names so InferenceDataset sorts correctly
            for i, img in enumerate(images):
                cv2.imwrite(os.path.join(tmpdir, f"{i:06d}.png"), img)

            dataset = InferenceDataset(path=tmpdir, image_size=self._img_size)
            loader = torch.utils.data.DataLoader(dataset, batch_size=1)
            preds = self._trainer.predict(
                model=self._model,
                dataloaders=loader,
                # ckpt_path=self.model_path,
            )

        # Map filename stem â score to restore original input order
        scored = {}
        maps = {}
        for batch in preds:
            for i in range(len(batch["image_path"])):
                stem = Path(batch["image_path"][i]).stem  # "000000", ...
                scored[stem] = float(batch["pred_scores"][i])

                if "anomaly_maps" in batch:
                    maps[stem] = batch["anomaly_maps"][i].cpu().numpy()

        results = []
        for i in range(len(images)):
            key = f"{i:06d}"
            score = scored[key]
            bboxes = []
            is_anomaly = score >= self.threshold
            print(f"score={score:.4f}  anomaly={is_anomaly}")
            try:
                if key in maps:
                    bboxes, hmap_norm = self._extract_bboxes_from_map(maps[key])
                    bboxes = [
                        [x + part_box[0], y + part_box[1], w, h] for x, y, w, h in bboxes
                    ]
            except Exception as e:
                print(f"[ERROR] in patchcore line 200 {e}")
                pass
            save_heatmap = True

            if save_heatmap and hmap_norm is not None:
                today = datetime.now().strftime("%Y-%m-%d")
                if is_anomaly:
                    saving_dir = f"/home/eternalrobotics/heatmap/{today}/{self.varient_name}/ANOMALY/"
                else:
                    saving_dir = f"/home/eternalrobotics/heatmap/{today}/{self.varient_name}/GOOD/"

                os.makedirs(saving_dir, exist_ok=True)
                out_path = os.path.join(saving_dir, f"{time.time()}.png")
                self._save_heatmap_with_bbox(
                    img, hmap_norm, bboxes, score,
                    "ANOMALY" if is_anomaly else "NORMAL",
                    out_path
                )
            results.append((score, is_anomaly, bboxes))
        return results
    
    def _save_heatmap_with_bbox(self, orig_img, hmap_norm, bboxes, score, label, out_path):
        """
        Correct handling of H/W for any aspect ratio
        """

        # Explicitly extract
        target_h = self._img_size[0]
        target_w = self._img_size[1]

        # Resize original image (cv2 expects W, H)
        orig = cv2.resize(orig_img, (target_w, target_h))
        orig_arr = orig.astype(np.float32) / 255.0

        # Normalize heatmap
        hmap = hmap_norm.squeeze()
        hmap = (hmap - hmap.min()) / (hmap.max() - hmap.min() + 1e-8)

        # Resize heatmap to EXACT same size as image
        hmap_resized = cv2.resize(hmap, (target_w, target_h))

        # Apply colormap AFTER resizing
        heat_rgb = cm.jet(hmap_resized)[..., :3]

        # Blend
        blend = np.clip(0.5 * orig_arr + 0.5 * heat_rgb, 0, 1)
        overlay = (blend * 255).astype(np.uint8)

        # Draw bounding boxes
        for (x, y, w, h) in bboxes:
            x1, y1 = int(x), int(y)
            x2, y2 = int(x + w), int(y + h)
            cv2.rectangle(overlay, (x1, y1), (x2, y2), (255, 0, 0), 2)

        # Plot
        fig, axes = plt.subplots(1, 3, figsize=(12, 4))

        axes[0].imshow(cv2.cvtColor(orig, cv2.COLOR_BGR2RGB))
        axes[0].set_title("Original")
        axes[0].axis("off")

        axes[1].imshow(hmap_resized, cmap="jet")
        axes[1].set_title(f"Map score={score:.4f}")
        axes[1].axis("off")

        axes[2].imshow(cv2.cvtColor(overlay, cv2.COLOR_BGR2RGB))
        axes[2].set_title(f"Overlay [{label}]")
        axes[2].axis("off")

        fig.tight_layout()
        fig.savefig(out_path, dpi=120, bbox_inches="tight")
        plt.close(fig)

    def _extract_bboxes_from_map(self, anomaly_map, thresh=0.5, min_area=50):
        hmap = anomaly_map.squeeze()

        hmap_norm = (hmap - hmap.min()) / (hmap.max() - hmap.min() + 1e-8)
        binary = (hmap_norm > thresh).astype(np.uint8) * 255

        kernel = np.ones((3, 3), np.uint8)
        binary = cv2.morphologyEx(binary, cv2.MORPH_OPEN, kernel)
        binary = cv2.dilate(binary, kernel, iterations=1)

        contours, _ = cv2.findContours(
            binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )

        bboxes = []
        for cnt in contours:
            x, y, w, h = cv2.boundingRect(cnt)
            if w * h >= min_area:
                bboxes.append([x, y, w, h])

        return bboxes, hmap_norm

    # ââ Visualisation âââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

    def draw_result(self, image, score, is_anomaly):
        """
        Overlay label and score on a copy of the image.

        Args:
            image      (ndarray): Original BGR image.
            score      (float)  : Anomaly score.
            is_anomaly (bool)   : Classification result.

        Returns:
            ndarray: Annotated BGR image.
        """
        out = image.copy()
        label = "ANOMALY" if is_anomaly else "NORMAL"
        color = (0, 0, 255) if is_anomaly else (0, 200, 0)
        cv2.putText(
            out,
            f"{label}  score={score:.4f}  thresh={self.threshold:.4f}",
            (10, 32),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.8,
            color,
            2,
            cv2.LINE_AA,
        )
        return out


# ââ Quick test ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
if __name__ == "__main__":
    CKPT = Path("/media/jay/MYUSB/8301/camera_8_croped_imagespatchcore_model_checkpoint2/checkpoints/epoch=0-step=8.ckpt")
    GOOD_DIR = Path(
        "/media/jay/MYUSB/8301/camera_8_croped_images/GOOD"
    )
    BEND_DIR = Path(
        "/media/jay/MYUSB/8301/camera_8_croped_images/GOOD"
    )
            

    detector = PatchCoreDetector()
    detector._img_size = (384,192)
    detector.load_model(CKPT,conf=.5,imgsz= "(384,192)")

    def run(folder, label, expect_normal):
        imgs = sorted(folder.glob("*.png")) + sorted(folder.glob("*.jpg"))
        if not imgs:
            print(f"No images in {folder}")
            return
        correct = 0
        print(f"\n{'='*68}")
        print(
            f"  {label}  ({len(imgs)} images)   expect={'NORMAL' if expect_normal else 'ANOMALY'}"
        )
        print(f"{'='*68}")
        print(f"  {'Image':<50} {'Score':>6}  Pred")
        print(f"  {'-'*65}")
        for p in imgs:
            img = cv2.imread(str(p))
            if img is None:
                continue
            score, is_anom,*_ = detector.predict([img])[0]
        #     ok = (not is_anom) if expect_normal else is_anom
        #     correct += int(ok)
        #     pred = "ANOMALY" if is_anom else "NORMAL "
        #     flag = "" if ok else "  <-- WRONG"
        #     print(f"  {p.name:<50} {score:.4f}  {pred}{flag}")
        # print(
        #     f"\n  Result: {correct}/{len(imgs)} correct  ({100*correct/len(imgs):.1f}%)"
        # )

    run(GOOD_DIR, "GOOD", expect_normal=True)
    run(BEND_DIR, "BEND", expect_normal=False)

    detector.unload_model()