import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const targetUrl = searchParams.get("url")

  if (!targetUrl) {
    return NextResponse.json({ error: "URL parameter is required" }, { status: 400 })
  }

  try {
    // Validate that it's a Vercel URL for security
    if (!targetUrl.includes("vercel.app")) {
      return NextResponse.json({ error: "Only Vercel URLs are allowed" }, { status: 403 })
    }

    const response = await fetch(targetUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
      },
    })

    if (!response.ok) {
      return NextResponse.json({ error: "Failed to fetch content" }, { status: response.status })
    }

    let content = await response.text()

    // Modify the HTML to fix relative URLs and add base tag
    const baseUrl = new URL(targetUrl).origin
    content = content.replace("<head>", `<head><base href="${baseUrl}/">`)

    // Fix any relative URLs in the content
    content = content.replace(/src="\/([^"]*?)"/g, `src="${baseUrl}/$1"`)
    content = content.replace(/href="\/([^"]*?)"/g, `href="${baseUrl}/$1"`)

    // Fix Next.js specific asset paths
    content = content.replace(/src="\/_next\/([^"]*?)"/g, `src="${baseUrl}/_next/$1"`)
    content = content.replace(/href="\/_next\/([^"]*?)"/g, `href="${baseUrl}/_next/$1"`)

    // Inject script to handle History API conflicts and iframe-specific fixes
    const historyFixScript = `
    <script>
      (function() {
        // Override History API methods to prevent SecurityError in iframe
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;
        
        history.pushState = function(state, title, url) {
          try {
            return originalPushState.call(this, state, title, url);
          } catch (e) {
            console.log('History pushState blocked in iframe:', e.message);
            // Silently fail instead of throwing error
            return;
          }
        };
        
        history.replaceState = function(state, title, url) {
          try {
            return originalReplaceState.call(this, state, title, url);
          } catch (e) {
            console.log('History replaceState blocked in iframe:', e.message);
            // Silently fail instead of throwing error
            return;
          }
        };

        // Override window.location methods that might cause issues
        const originalAssign = window.location.assign;
        const originalReplace = window.location.replace;
        
        window.location.assign = function(url) {
          try {
            return originalAssign.call(this, url);
          } catch (e) {
            console.log('Location assign blocked in iframe:', e.message);
            return;
          }
        };
        
        window.location.replace = function(url) {
          try {
            return originalReplace.call(this, url);
          } catch (e) {
            console.log('Location replace blocked in iframe:', e.message);
            return;
          }
        };

        // Prevent form submissions that might cause navigation issues
        document.addEventListener('submit', function(e) {
          const form = e.target;
          if (form.method && form.method.toLowerCase() === 'get') {
            // Allow GET forms but prevent navigation
            e.preventDefault();
            console.log('Form submission prevented in iframe');
          }
        });

        // Override console.error to reduce noise from blocked operations
        const originalConsoleError = console.error;
        console.error = function(...args) {
          const message = args[0];
          if (typeof message === 'string' && 
              (message.includes('History') || 
               message.includes('replaceState') || 
               message.includes('pushState'))) {
            // Suppress history-related errors
            return;
          }
          return originalConsoleError.apply(this, args);
        };

        console.log('Iframe compatibility fixes applied');
      })();
    </script>
    `

    // Inject the script right after the opening <head> tag
    content = content.replace("<head>", `<head>${historyFixScript}`)

    // Also add meta tags to help with iframe compatibility
    const iframeMeta = `
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="frame-ancestors *">
    `
    content = content.replace("<head>", `<head>${iframeMeta}`)

    return new NextResponse(content, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Frame-Options": "ALLOWALL",
        "Content-Security-Policy": "frame-ancestors *",
        "Cross-Origin-Embedder-Policy": "credentialless",
        "Cross-Origin-Resource-Policy": "cross-origin",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "*",
      },
    })
  } catch (error) {
    console.error("Proxy error:", error)
    return NextResponse.json({ error: "Failed to proxy content" }, { status: 500 })
  }
}
