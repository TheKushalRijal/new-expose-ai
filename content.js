// content.js


// A Set to store unique post texts
let collectedPosts = new Set();
let isExtensionActive = false;

// Check if extension is active
chrome.storage.local.get(['extensionActive'], function(result) {
  isExtensionActive = result.extensionActive || false;
  console.log("📋 Content script - Extension state:", isExtensionActive ? "ACTIVE" : "INACTIVE");
  
  if (isExtensionActive) {
    console.log("✅ Extension is active, starting post extraction...");
    startExtraction();
  } else {
    console.log("⚠️ Extension is inactive, waiting for activation...");
  }
});

// Listen for extension toggle messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "TOGGLE_EXTENSION") {
    isExtensionActive = message.active;
    console.log("🔄 Content script received toggle:", isExtensionActive ? "ACTIVE" : "INACTIVE");
    
    if (isExtensionActive) {
      startExtraction();
    } else {
      stopExtraction();
    }
  }
  
  if (message.type === "GET_REDDIT_POSTS") {
    sendResponse(Array.from(collectedPosts));
  }
});


// main scrappingh starts here, work from here
function startExtraction() {
  console.log("🎯 Starting Reddit post extraction...");
  
  // Run initial extraction
  setTimeout(() => {
    extractPosts();
    if (collectedPosts.size > 0) {
      chrome.runtime.sendMessage({ type: "REDDIT_POSTS", data: Array.from(collectedPosts) });
    }
  }, 2000);
  console.log("⏲️ Initial extraction scheduled in 2 seconds. see the collected post",collectedPosts);
  // Start observing for new posts
  //if (observer) {
   // observer.observe(document.body, { childList: true, subtree: true });
  //}
}

function stopExtraction() {
  console.log("🛑 Stopping Reddit post extraction...");
  
  // Stop observing
  if (observer) {
    observer.disconnect();
  }
  
  // Clear collected posts
  collectedPosts.clear();
}





// Extract all visible posts currently in the DOM
function extractPosts() {
  if (!isExtensionActive) return;
  
  const postSelectors = [
    'shreddit-post', 
    '[data-testid="post-container"]',
    'article[data-testid="post-container"]',
    'div[data-click-id="body"]',
    'div.thing',
    'article',
  ];

  postSelectors.forEach(selector => {
    const posts = document.querySelectorAll(selector);
    posts.forEach(post => {
      let root = post.shadowRoot || post;

      // Title
      const titleEl = root.querySelector('h1, h2, h3, [slot="title"], a[data-click-id="body"], a[data-click-id="title"]');
      const title = titleEl?.innerText.trim() || '';

      // Body
      const bodyEl = root.querySelector('[slot="text-body"], [data-click-id="text"], .usertext-body, p, .Post-content, .Post-body');
      const body = bodyEl?.innerText.trim() || '';

      // Subreddit
      const subredditEl = root.querySelector('a[data-click-id="subreddit"], a[href^="/r/"]');
      const subreddit = subredditEl?.innerText.trim() || '';

      // Timestamp
      const timeEl = root.querySelector('a[data-click-id="timestamp"], a[href*="/comments/"] time');
      const age = timeEl?.innerText.trim() || '';

      if ((title || body) && !collectedPosts.has(title + body)) {
        const postData = { title, body, subreddit, age };
        collectedPosts.add(title + body);

        console.log("🧠 New Post:", postData);

        // Highlight only the body text if it exists
        if (body && bodyEl && !bodyEl.dataset.redditHighlighted) {
          bodyEl.style.color = "red";
          bodyEl.style.backgroundColor = "#2e16e3ff";
          bodyEl.dataset.redditHighlighted = "true";
        }

        chrome.runtime.sendMessage({ type: "REDDIT_POSTS", data: postData });
      }
    });
  });
}








// Watch dynamically loaded posts
const observer = new MutationObserver(() => {
  if (isExtensionActive) {
    extractPosts();
  }
});
