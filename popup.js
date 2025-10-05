// popup.js

document.addEventListener('DOMContentLoaded', function() {
    const toggleSwitch = document.getElementById('toggleSwitch');
    const statusText = document.getElementById('statusText');
    const extractBtn = document.getElementById('extract');
    const testBtn = document.getElementById('test');
    const results = document.getElementById('results');
    
    let isExtensionActive = false;
    
    // Load saved state
    chrome.storage.local.get(['extensionActive'], function(result) {
        isExtensionActive = result.extensionActive || false;
        updateUI();
    });
    
    // Toggle switch click handler
    toggleSwitch.addEventListener('click', function() {
        isExtensionActive = !isExtensionActive;
        
        // Save state
        chrome.storage.local.set({extensionActive: isExtensionActive});
        
        // Send message to background script
        chrome.runtime.sendMessage({
            type: 'TOGGLE_EXTENSION',
            active: isExtensionActive
        });
        
        updateUI();
        
        if (isExtensionActive) {
            results.innerHTML = '<div style="color: green;">✅ Extension activated! Background processing will start automatically on Reddit pages.</div>';
        } else {
            results.innerHTML = '<div style="color: red;">❌ Extension deactivated. Background processing stopped.</div>';
        }
    });
    
    function updateUI() {
        if (isExtensionActive) {
            toggleSwitch.classList.add('active');
            statusText.textContent = 'Extension Active';
            statusText.className = 'status-text status-active';
            extractBtn.disabled = false;
            testBtn.disabled = false;
        } else {
            toggleSwitch.classList.remove('active');
            statusText.textContent = 'Extension Inactive';
            statusText.className = 'status-text status-inactive';
            extractBtn.disabled = true;
            testBtn.disabled = true;
        }
    }
    
    extractBtn.addEventListener('click', async () => {
        if (!isExtensionActive) {
            results.innerHTML = '<div style="color: red;">Please activate the extension first!</div>';
            return;
        }
        
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (!tab.url.includes('reddit.com')) {
                results.innerHTML = '<div style="color: red;">Please navigate to Reddit first!</div>';
                return;
            }
            
            // Get posts from content script
            const response = await chrome.tabs.sendMessage(tab.id, { type: "GET_REDDIT_POSTS" });
            
            if (response && response.length > 0) {
                results.innerHTML = `
                    <h4>Found ${response.length} posts:</h4>
                    ${response.map((post, i) => `
                        <div class="post-item">
                            <strong>Post ${i + 1}:</strong><br>
                            ${post.substring(0, 150)}${post.length > 150 ? '...' : ''}
                        </div>
                    `).join('')}
                `;
            } else {
                results.innerHTML = '<div style="color: orange;">No posts found. Check console for debugging info.</div>';
            }
        } catch (error) {
            results.innerHTML = `<div style="color: red;">Error: ${error.message}</div>`;
            console.error('Popup error:', error);
        }
    });
    
    testBtn.addEventListener('click', async () => {
        if (!isExtensionActive) {
            results.innerHTML = '<div style="color: red;">Please activate the extension first!</div>';
            return;
        }
        
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (!tab.url.includes('reddit.com')) {
                results.innerHTML = '<div style="color: red;">Please navigate to Reddit first!</div>';
                return;
            }
            
            // Test selectors
            const testResults = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                func: () => {
                    const selectors = [
                        '[data-testid="post-container"]',
                        'div[data-click-id="body"]',
                        'div.thing',
                        'article',
                        '[data-test-id="post-content"]',
                        'div[data-post-click-location]',
                        'shreddit-post',
                        '[slot="post-media-container"]'
                    ];
                    
                    const selectorResults = selectors.map(selector => ({
                        selector,
                        count: document.querySelectorAll(selector).length
                    }));
                    
                    return {
                        url: window.location.href,
                        selectors: selectorResults,
                        totalElements: document.querySelectorAll('*').length
                    };
                }
            });
            
            const data = testResults[0].result;
            results.innerHTML = `
                <h4>Selector Test Results:</h4>
                <p><strong>URL:</strong> ${data.url}</p>
                <p><strong>Total DOM elements:</strong> ${data.totalElements}</p>
                <h5>Selector matches:</h5>
                ${data.selectors.map(s => `
                    <div>${s.selector}: <strong>${s.count}</strong> matches</div>
                `).join('')}
            `;
            
        } catch (error) {
            results.innerHTML = `<div style="color: red;">Error: ${error.message}</div>`;
            console.error('Test error:', error);
        }
    });
});