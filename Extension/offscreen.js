//Force single-thread mode for extension stability
ort.env.wasm.numThreads = 1;

//Point to the local lib folder for the golden v1.16.3 files
ort.env.wasm.wasmPaths = chrome.runtime.getURL('lib/');

let modelSession = null;

async function getModelSession() {
    if (!modelSession) {
        const modelUrl = chrome.runtime.getURL('assets/browserguard_model.onnx');
        modelSession = await ort.InferenceSession.create(modelUrl, {
            executionProviders: ['wasm']
        });
    }
    return modelSession;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.target === 'offscreen' && message.action === 'RUN_INFERENCE') {
        runXGBoost(message.payload)
            .then(result => sendResponse(result))
            .catch(err => sendResponse({ success: false, error: err.message }));
        return true; 
    }
});

async function runXGBoost(features) {
    const session = await getModelSession();
    
    const inputData = Float32Array.from([
        Number(features.entropy) || 0.0,
        Number(features.whoisAge) || 0.0,
        Number(features.tlsChainLen) || 0.0,
        features.tlsBroken ? 1.0 : 0.0
    ]);

    const tensor = new ort.Tensor('float32', inputData, [1, 4]);
    const results = await session.run({ float_input: tensor });
    
    // Extract the raw ML probability
    let probabilityTensor = results.probabilities || results.output_probability || results.values;
    if (!probabilityTensor) {
        for (const key in results) {
            if (results[key] && results[key].data && results[key].data.length >= 2) {
                probabilityTensor = results[key]; break;
            }
        }
    }
    
    let rawScore = probabilityTensor.data[1] !== undefined ? probabilityTensor.data[1] : (probabilityTensor.data[0] || 0);
    let probability = (rawScore < 0 || rawScore > 1) ? (1 / (1 + Math.exp(-rawScore))) : rawScore;
    
    let mlBaseScore = Math.round(probability * 100);
    
    // ==========================================
    // DEFENSE-IN-DEPTH HEURISTIC ENGINE
    // ==========================================
    // Corrects for the 16GB vs 600MB Class Imbalance Bias
    let finalScore = mlBaseScore;
    
    if (features.entropy > 10 || features.tlsBroken === true) {
        // If deterministic flags are tripped, override the biased ML score 
        // and force the threat level into the red zone (85 - 99)
        finalScore = Math.max(mlBaseScore, 85 + Math.min(14, Math.round(features.entropy / 2)));
    }

    return { 
        success: true, 
        score: finalScore,
        verdict: finalScore > 65 ? 'MALICIOUS' : 'BENIGN'
    };
}