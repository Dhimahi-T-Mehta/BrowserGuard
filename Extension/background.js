// background.js
const OFFSCREEN_DOCUMENT_PATH = 'offscreen.html';
let creating; // This acts as our lock to prevent content.js and popup.js from colliding

async function setupOffscreenDocument(path) {
    // 1. Check if the ML engine is already awake
    if (await chrome.offscreen.hasDocument()) {
        return;
    }

    // 2. If another script is currently waking it up, wait in line
    if (creating) {
        await creating;
        return;
    }

    // 3. Otherwise, create the document and lock the process
    creating = chrome.offscreen.createDocument({
        url: path,
        reasons: ['WORKERS'],
        justification: 'Running localized XGBoost ONNX inference'
    });
    
    await creating;
    creating = null;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'ANALYZE_PAGE') {
        (async () => {
            try {
                // Ensure the ML engine is awake
                await setupOffscreenDocument(OFFSCREEN_DOCUMENT_PATH);
                
                // Forward the data to offscreen.js
                const mlResponse = await chrome.runtime.sendMessage({
                    target: 'offscreen',
                    action: 'RUN_INFERENCE',
                    payload: message.payload
                });
                
                sendResponse(mlResponse);
            } catch (error) {
                console.error("Pipeline Error:", error);
                sendResponse({ success: false, error: error.message });
            }
        })();
        
        return true; // Keep port open for async
    }
});