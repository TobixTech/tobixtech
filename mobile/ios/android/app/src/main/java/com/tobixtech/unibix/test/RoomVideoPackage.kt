package com.tobixtech.unibix.test

import android.annotation.SuppressLint
import android.graphics.Color
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import android.view.Gravity
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManager
import com.facebook.react.uimanager.annotations.ReactProp

/** A dedicated listing media surface, not a general-purpose in-app browser. */
class RoomVideoPackage : ReactPackage {
  override fun createViewManagers(reactContext: ReactApplicationContext):
      List<ViewManager<in Nothing, in Nothing>> = listOf(RoomVideoManager())
}

class RoomVideoManager : SimpleViewManager<RoomVideoView>() {
  override fun getName() = "UnibixRoomVideo"
  override fun createViewInstance(context: ThemedReactContext) = RoomVideoView(context)

  @ReactProp(name = "listingId")
  fun setListingId(view: RoomVideoView, id: String?) = view.setListing(id)

  override fun onDropViewInstance(view: RoomVideoView) {
    view.release()
    super.onDropViewInstance(view)
  }
}

@SuppressLint("SetJavaScriptEnabled")
class RoomVideoView(private val reactContext: ThemedReactContext) :
    FrameLayout(reactContext), LifecycleEventListener {
  private val uuid = Regex("^[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$")
  private var page: String? = null
  private var web: WebView? = null
  private var message: TextView? = null
  private var active = true
  private var released = false

  init {
    setBackgroundColor(Color.rgb(3, 7, 10))
    reactContext.addLifecycleEventListener(this)
  }

  fun setListing(id: String?) {
    val target = id?.takeIf(uuid::matches)?.let {
      "https://tobixfuoye.com.ng/api/unibix/rooms/$it/video?inline=1"
    }
    if (page == target) return
    page = target
    if (active) showPlayer()
  }

  private fun showPlayer() {
    if (released) return
    clearPlayer()
    val url = page ?: return
    val player = WebView(reactContext)
    web = player
    player.setBackgroundColor(Color.rgb(3, 7, 10))
    player.overScrollMode = OVER_SCROLL_NEVER
    player.isVerticalScrollBarEnabled = false
    player.isHorizontalScrollBarEnabled = false
    with(player.settings) {
      // Trusted embeds need scripts, but the first-party document forbids its own
      // scripts via CSP. There is no JavaScript interface or access to app storage.
      javaScriptEnabled = true
      domStorageEnabled = true
      allowFileAccess = false
      allowContentAccess = false
      javaScriptCanOpenWindowsAutomatically = false
      setSupportMultipleWindows(false)
      mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
      mediaPlaybackRequiresUserGesture = true
      setGeolocationEnabled(false)
    }
    CookieManager.getInstance().setAcceptThirdPartyCookies(player, false)
    player.webChromeClient = WebChromeClient()
    player.webViewClient = object : WebViewClient() {
      override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        val next = request.url
        if (request.isForMainFrame) return next.toString() != page
        // Embedded providers can only navigate their own frame to an approved
        // player origin. Regular media resources are evaluated by the page CSP.
        return next.scheme != "https" || next.port != -1 ||
            next.host !in setOf("www.youtube-nocookie.com", "player.vimeo.com")
      }

      override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
        if (request.isForMainFrame && view === web) showFailure()
      }

      override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, error: WebResourceResponse) {
        if (request.isForMainFrame && view === web) showFailure()
      }

      override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
        if (view === web) showFailure(rendererGone = true)
        return true
      }
    }
    addView(player, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
    player.loadUrl(url)
  }

  private fun showFailure(rendererGone: Boolean = false) {
    // Avoid calling WebView load/pause APIs on a terminated renderer.
    clearPlayer(rendererGone)
    val note = TextView(reactContext)
    message = note
    note.text = "Video unavailable. Check your connection and try reloading."
    note.setTextColor(Color.WHITE)
    note.gravity = Gravity.CENTER
    note.setPadding(20, 12, 20, 12)
    addView(note, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
  }

  private fun clearPlayer(rendererGone: Boolean = false) {
    val player = web
    web = null
    if (player != null) {
      if (!rendererGone) {
        player.stopLoading()
        player.onPause()
      }
      removeView(player)
      player.destroy()
    }
    message?.let { removeView(it) }
    message = null
  }

  override fun onHostResume() {
    if (active || released) return
    active = true
    showPlayer()
  }

  override fun onHostPause() {
    active = false
    // Destroying the player also stops audio from third-party iframes.
    clearPlayer()
  }

  override fun onHostDestroy() = release()

  fun release() {
    if (released) return
    released = true
    reactContext.removeLifecycleEventListener(this)
    clearPlayer()
  }
}
