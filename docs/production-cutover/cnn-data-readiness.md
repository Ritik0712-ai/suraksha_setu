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

## Individual review and leakage controls (31 Dec 2026)

All 159 initial Commons candidates received an individual metadata suitability decision. Downloaded and visually inspected 31 initial plausible garbage/waterlogging candidates; the other 128 were excluded at metadata review due to missing fault evidence, target-domain mismatch, artwork, or unverifiable legal encroachment. Additional targeted searches covered water leakage, water main breaks, damaged water supply and fly-tipping in India. Five additional images were visually reviewed, including a documented water-supply leak. Of 164 total individually recorded decision rows, eight were retained as qualified candidate images, 28 visually excluded or deferred, and 128 excluded at metadata review.

| Class | Qualified candidate photos to date | Minimum target |
| --- | ---: | ---: |
| Road damage | 400 | 300 |
| Garbage | 6 | 300 |
| Streetlight | 0 | 300 |
| Waterlogging | 1 | 300 |
| Water supply | 1 | 300 |
| Encroachment | 0 | 300 |
| Other | 0 | 300 |

The Commons additions have individually stored source URLs, image-license/attribution and download/transformed hashes, including the [Charkop self-dedicated public-domain photograph](https://commons.wikimedia.org/wiki/File:Charkop_Dumping.JPG) and [Indian water-pipeline leakage photograph](https://commons.wikimedia.org/wiki/File:Water_dripping_out_of_an_urban_water_supply_pipeline_in_India_20120311.jpg). The Chennai flood photograph has documented Flickr-license review on Commons. Correlated cow/buffalo waste and lake-waste views were reduced to one representative each; the two Jangammet school-waste captures share one group. Ambiguous mixed-class images, identifiable people, third-party images with unclear source permission, distant smoke, healthy street lamps and claims of legal encroachment without evidence were excluded or deferred. Images from UK or European tracks, African waterlogging, and other unrelated environments were excluded from the target-domain intake.

Local reviewed provenance lives in `EPICS/ml-data/source-metadata/commons-reviewed-intake.json`, source capture groups in `commons-reviewed-groups.json`, image files in `raw/commons_india/`, and additional source search metadata in `commons-additional-candidates.json`. The final eight retained images were prepared as an actual grouped preview across seven groups (garbage 5 train/1 validation, waterlogging 1 train, water supply 1 train). The release validator refused this incomplete dataset, which has no independent held-out test group yet. No trained model or model card was generated.

The training scripts now support reviewed capture-group assignments, keep each group in only one partition across all classes, and retain hashes and source paths in the preparation manifest. Release training, evaluation and export validate all seven class counts, coverage in each partition, exact hashes and perceptual duplicate crossings. Existing explicitly marked version-zero smoke scripts remain test-only. The full LiteRT held-out verification now recomputes Keras and LiteRT accuracy, class metrics, confusion matrix and agreement on every test image; requires 87% accuracy for each runtime and 95% agreement; and writes release artifacts only after those checks succeed. A road-image route/site grouping still requires verification before the 400-image road pool can qualify for a held-out split. No unverified or synthetic images have been used for release training.

A further legitimate source was identified: [pLitterStreet (CC BY 4.0)](https://zenodo.org/records/8288500), with roadside litter-pile annotations across Thailand, Vietnam and Sri Lanka ([publisher locations](https://github.com/gicait/pLitter)). Its Sri Lankan images could be a supplemental training pool after actual label, privacy and grouped-route review; an independent India-specific held-out set would still be required. The initial official source API returned HTTP 429. On a later retry the official record and 8,764,662-byte annotated archive were retrieved and matched the publisher MD5 `2484e076b1e9d66036b0a15e9928692f`. Its 10-class COCO annotations contained 21 pile-positive Sri Lankan frames; 14 have a pile covering at least 5% of the frame and matched unique entries of the original ZIP directory. Bounded archive ranges retrieved one real image, `Hanwella_2022_GX010104_140.jpg`, with the published ZIP member CRC verified. Visual review confirmed a roadside accumulation of discarded bags/litter with no visible identifiable person or plate. It is retained as a **supplemental** garbage candidate, group `Hanwella_2022_GX010104`, outside any India held-out set; the remaining 13 were not retrieved after a timeout and HTTP 429. Its local source/annotation/license/group and image hashes are in `EPICS/ml-data/source-metadata/plitterstreet-reviewed-intake.json`; the image is in `raw/plitterstreet_supplemental/garbage/`. No additional India-qualified photos or model accuracy are claimed.

## Approved future milestone (31 Dec 2026)

The owner approved manual complaint categorization for the initial beta. Seven-class CNN training, legitimate image-level rights verification and held-out/TFLite acceptance continue in a separate milestone. The current qualified sources and capture-group splits remain the basis for future intake. Acquire independently captured, licensed, individually labelled images for the six underrepresented categories, retain source URLs, licenses, label evidence, duplicate/capture groups and reviewer records, and require the documented all-class minimum and group-disjoint training/validation/test checks before training. Report real held-out confusion matrix, per-class metrics, aggregate accuracy and TFLite parity; no model artifact or accuracy claim exists yet. Publication of a validated model and re-enabling automatic classification require a separate reviewed release.
