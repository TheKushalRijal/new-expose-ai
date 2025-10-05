// background.js

console.log("🔧 Background script loaded");

let isExtensionActive = false;

// Load saved state on startup
chrome.storage.local.get(['extensionActive'], function(result) {
  isExtensionActive = result.extensionActive || false;
  console.log("📋 Extension state loaded:", isExtensionActive ? "ACTIVE" : "INACTIVE");
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "REDDIT_POSTS") {
    if (!isExtensionActive) {
      console.log("⚠️ Extension is inactive, ignoring Reddit posts");
      return;
    }
    
    console.log("📥 Received Reddit posts from tab:", sender.tab?.url);
    console.log("📊 Number of posts:", message.data.length);
    console.log("📝 Posts:", message.data);
    
    // TODO: Add your background processing code here
    // This is where you'll add the code to process the Reddit posts
    // when the extension is active
    
    processRedditPosts(message.data);
  }
  
  if (message.type === "TOGGLE_EXTENSION") {
    isExtensionActive = message.active;
    console.log("🔄 Extension toggled:", isExtensionActive ? "ACTIVE" : "INACTIVE");
    
    if (isExtensionActive) {
      console.log("✅ Extension activated - background processing enabled");
      // TODO: Add activation logic here
    } else {
      console.log("❌ Extension deactivated - background processing disabled");
      // TODO: Add deactivation logic here
    }
  }
});

// Function to process Reddit posts - you can modify this later
function processRedditPosts(posts) {
  if (!isExtensionActive) return;
  
  console.log("🚀 Processing", posts.length, "Reddit posts in background...");
  
  // TODO: Add your processing logic here
  // For example:
  // - Send to an API
  // - Store in local storage
  // - Analyze sentiment
  // - Extract keywords
  // etc.
  
  // Placeholder for now
  posts.forEach((post, index) => {
    console.log(`📄 Processing post ${index + 1}:`, post.substring(0, 50) + "...");
  });
}

// Add action click handler for manual testing
chrome.action.onClicked.addListener(async (tab) => {
  console.log("🖱️ Extension icon clicked on:", tab.url);
  
  if (tab.url?.includes('reddit.com')) {
    try {
      // Inject and execute the content script manually if needed
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          console.log("🔄 Manual extraction triggered");
          if (typeof extractPosts === 'function') {
            extractPosts();
            return Array.from(collectedPosts || []);
          }
          return [];
        }
      });
      
      console.log("🎯 Manual extraction results:", results[0]?.result);
    } catch (error) {
      console.error("❌ Error during manual extraction:", error);
    }
  } else {
    console.log("⚠️ Not on Reddit page");
  }
});
