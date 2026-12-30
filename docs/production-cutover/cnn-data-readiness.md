# Complaint CNN data readiness

The project handover, local integration and Android checkouts, model-serving path, GitHub Releases and connected project Drive were reviewed. No genuine trained classifier or field dataset was found. The owner confirmed no consented field dataset is available and approved the use of verifiable public licensed sources.

## Actual data intake

Downloaded the exact 526,709,145-byte India archive member from the original RDD2022 Figshare ZIP. Its CRC32 matched the published containing ZIP directory (4052154104). The official publisher specifies CC BY-SA 4.0 for dataset images. From its annotated training partition, extracted 400 unique positive road-damage photographs with D00/D10/D20/D40 annotations. The local intake records the original image and XML path, annotations, original and transformed SHA-256 and license for each photo. Re-encoded RGB JPEGs with metadata stripped and maximum side 640 px.

The actual `ml/prepare_dataset.py` pipeline completed with 280 train, 60 validation and 60 test images for road_damage; zero for each of the other six classes. These folders are a preparation preview only. Correlated driving-route images require grouped split and leakage review before any production accuracy assessment.

Local artifacts under the project SSD `EPICS/ml-data/`:

- `source-metadata/RDD2022_India.zip`
- `source-metadata/road-damage-intake.json`
- `raw/rdd2022_india/road_damage/`
- `road-only-preview-2026-12-30/manifest.json`

Sources: [original publisher](https://github.com/sekilab/RoadDamageDetector), [Figshare source archive](https://api.figshare.com/v2/articles/21431547), [RDD2022 paper](https://arxiv.org/abs/2209.08538), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Other sources assessed

| Class | Intake decision |
| --- | --- |
| Garbage | TACO annotations examined: 1,500 images, with no populated standard licenses table; 715 lack license metadata, 466 refer to OpenLitterMap ODbL database rights and 319 say only CC without version. Require original image-level permissions and appropriate labels. Open Images object presence alone does not establish a complaint. |
| Streetlight | The Chennai functional/nonfunctional dataset has no explicit image license in its repository. The CC BY Bristol fixed-camera dataset is repeated imagery in a different environment; it lacks verified village complaint fault labels. |
| Waterlogging | The PMGSY citizen-photo paper does not supply a separately licensed image archive; flood-detection imagery requires rights and domain/label verification. |
| Water supply | No verified annotated, licensed fault-image collection established. Healthy pumps or taps cannot stand in for supply faults. |
| Encroachment | No verified suitable annotated public corpus established. Sidewalk-obstruction annotations and imagery have separate licensing and an image alone cannot establish legal encroachment. |
| Other | Needs genuine representative negative/out-of-scope complaints and independently reviewed labels, rather than arbitrary images. |

Sources: [TACO](https://github.com/pedropro/TACO), [Open Images V7 licensing](https://storage.googleapis.com/openimages/web/download_v7.html), [Chennai streetlight dataset](https://github.com/Team16Project/Street-Light-Dataset), [Bristol dataset](https://zenodo.org/records/6046759), [PMGSY study](https://isprs-annals.copernicus.org/articles/X-5-W2-2025/203/2025/isprs-annals-X-5-W2-2025-203-2025.pdf), [Sidewalk accessibility data](https://sidewalk-pittsburgh.cs.washington.edu/api).

A bounded Wikimedia Commons category metadata intake also identified 159 image-page candidates carrying Creative Commons license URLs across garbage dumps in India (27), waterlogged roads (30), waterlogged vehicle tracks (50), street lights in India (49), and encroachment (3). Their source URLs and attribution metadata are stored locally in `source-metadata/commons-candidate-metadata.json`. The category results require per-image rights, visual fault-label and domain review; they are not included in the 400 qualified road-damage photos. Some categories have more pages. See [Commons garbage dumps in India](https://commons.wikimedia.org/wiki/Category:Garbage_dumps_in_India), [waterlogged roads](https://commons.wikimedia.org/wiki/Category:Waterlogged_roads) and [street lights in India](https://commons.wikimedia.org/wiki/Category:Street_lights_in_India).

## Model release gate

The documented seven-class target requires at least 300 valid images per class, independent held-out evaluation and at least 87% test accuracy. Once all classes are qualified, run the documented MobileNetV2 training, evaluation and float16 export; report actual per-class metrics, confusion matrix, dataset provenance, model and dataset fingerprints and independent Keras/TFLite agreement (minimum 95%). Verify every class on held-out LiteRT images, since agreement on only the first sorted images cannot establish coverage across seven classes. Confirm overall and per-class held-out performance after conversion. Preserve source licensing obligations and artifact redistribution review.

No production model or model card exists from this intake. Accuracy, F1, inference performance and compatibility with a genuine trained model remain unmeasured. The synthetic fixture remains strictly test-only. The current manual category flow is available if the owner explicitly approves a limited rollout.
