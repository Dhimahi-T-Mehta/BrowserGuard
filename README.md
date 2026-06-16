# 🛡️ BrowserGuard: ML-Powered Threat Interceptor

A Manifest V3 Chrome Extension that performs real-time Phishing and Cryptojacking detection entirely locally using WebAssembly and an XGBoost machine learning model.

## 🧠 Architecture
* **Machine Learning Pipeline:** Trained an XGBoost classifier on a 16GB dataset of benign and malicious domains. Converted the model to `.onnx` for browser deployment.
* **In-Browser Inference:** Utilizes `onnxruntime-web` (WebAssembly) inside an MV3 Offscreen Document to run ML inference with 0ms server latency and total user privacy.
* **Heuristic Engine:** Dynamically calculates Shannon Entropy of URLs and uses a `MutationObserver` to intercept malicious DOM injections and hidden WebWorkers.

## 🚀 Installation (Developer Preview)
Because this extension runs custom Machine Learning binaries, it is distributed directly via GitHub Releases.

1. Go to the [Releases page](../../releases) on this repository.
2. Download the latest `BrowserGuard-v1.0.zip` file and extract it to a folder.
3. Open Google Chrome and navigate to `chrome://extensions/`.
4. Turn on **Developer mode** (top right corner).
5. Click **Load unpacked** (top left) and select the extracted folder.