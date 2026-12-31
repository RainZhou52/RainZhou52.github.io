<div align="center">
  <img src="mark.svg" width="56" alt="">
  <h1>Chronos4D</h1>
  <h3>Consistent Novel-View Synthesis of Dynamic Scenes from Unposed Videos</h3>
  <p>Xiaoyu Zhou · Jiahao You · Yajiao Xiong · Dingwei Xian · Yongtao Wang · Ming-Hsuan Yang</p>
  <p>
    <strong><a href="https://chronos4d.github.io/">Project page</a></strong> &nbsp;·&nbsp;
    <a href="https://chronos4d.github.io/TPAMI_Chronos4D_Submit.pdf">Paper (PDF)</a> &nbsp;·&nbsp;
    <a href="https://chronos4d.github.io/#capabilities">Video gallery</a> &nbsp;·&nbsp;
    <a href="https://chronos4d.github.io/#method">Method</a> &nbsp;·&nbsp;
    <a href="https://chronos4d.github.io/#data">Experiments</a> &nbsp;·&nbsp;
    <a href="#citation">BibTeX</a> &nbsp;·&nbsp;
    <a href="https://rainzhou52.github.io/">Mirror</a>
  </p>
</div>

**What would another camera have seen at that exact moment?** Chronos4D takes one or more recordings without camera poses and synthesizes videos along new camera paths. You can follow a performer's gesture from another angle, compare two paths where they meet, or return to a familiar view after a long camera move.

<a href="https://chronos4d.github.io/#motivation">
  <img src="figures/motivation.png" width="100%" alt="Three tests of consistency. A guitarist's hand matches the recording, two camera paths agree on a statue, and a shoreline is preserved on a return visit.">
</a>

## Explore the results

Select a scene, drag the 3D trajectory to rotate it, and scrub the shared timeline to compare the same instant across videos. The speed control cycles through 1×, 2× and 5×.

| Question | Interactive examples |
| --- | --- |
| What can we recover from partial views of the same event? | [Multi-source results](https://chronos4d.github.io/#capabilities) · Try the three- and eight-camera concert recordings. |
| How far can we move from a single recording? | [Single-source results](https://chronos4d.github.io/#combinations) · Explore 63 camera paths across 16 DAVIS sequences. |
| Do independently chosen paths agree where they meet? | [Multi-to-multi](https://chronos4d.github.io/#multi) · Compare the four target paths at matching poses and times. |
| How does the number of inputs affect fidelity? | [Multi-to-single](https://chronos4d.github.io/#results) · [Single-to-single](https://chronos4d.github.io/#video) |
| What happens as the camera travels farther and returns? | [Long-horizon generation](https://chronos4d.github.io/#worldatlas) · [Closed-loop revisits](https://chronos4d.github.io/#revisit) |
| How well does the reconstruction match held-out views? | [Dynamic scenes on DyCheck](https://chronos4d.github.io/#dynamic) · [Static scenes on RealEstate10K](https://chronos4d.github.io/#static) |
| Which components contribute to consistency? | [Ablation studies](https://chronos4d.github.io/#ablation) · [All eight quantitative tables](https://chronos4d.github.io/#data) |

## How it works

Chronos4D reconstructs a shared latent 4D Gaussian field. It accumulates static structure across frames and keeps a separate dynamic state for each timestamp. Querying the field along a new camera path gives the video generator spatial and temporal cues for each target frame.

The generator retrieves evidence from the original recordings and from previously synthesized views. It adjusts their contributions locally so that generated history can fill gaps while the recordings anchor visible details.

[![Chronos4D architecture, from unposed recordings through latent reconstruction and memory-guided generation to novel views](figures/method.png)](https://chronos4d.github.io/#method)

**Full-resolution figures** &nbsp; [Motivation (PDF)](figures/motivation.pdf) · [Method (PDF)](figures/method.pdf)

## Run the project page locally

This repository contains the static website, figures and precomputed comparisons. Viewing the results requires no model weights or GPU.

```bash
git clone --depth 1 https://github.com/Chronos4D/Chronos4D.github.io.git
cd Chronos4D.github.io
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://127.0.0.1:8000/). You can also open `index.html` directly for offline playback.

<details>
<summary>Website files and paper links</summary>

- `catalog.js` connects scenes and camera paths to the clips in `results/`. The published clips are compressed for web playback.
- `trajectory.js` draws the camera paths. `metrics.js` contains the quantitative tables.
- The Paper and PDF buttons open `TPAMI_Chronos4D_Submit.pdf`. To activate the Appendix buttons, upload `Chronos4D-Appendix.pdf` beside `index.html`. On HTTP or HTTPS the buttons become active once the file is available.

</details>

## Citation

```bibtex
@misc{chronos4d,
  title  = {{Chronos4D}: Consistent Novel-View Synthesis of Dynamic Scenes from Unposed Videos},
  author = {Xiaoyu Zhou and Jiahao You and Yajiao Xiong and Dingwei Xian and Yongtao Wang and Ming-Hsuan Yang}
}
```

## License

The website code is distributed under the [Apache License 2.0](LICENSE). Third-party footage and datasets remain subject to their respective licenses and terms of use.
