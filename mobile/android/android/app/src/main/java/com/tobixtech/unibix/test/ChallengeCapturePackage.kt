package com.tobixtech.unibix.test

import android.view.Window
import android.view.WindowManager
import java.util.UUID
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.uimanager.ViewManager

class ChallengeCapturePackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
      listOf(ChallengeCaptureModule(context))

  override fun createViewManagers(context: ReactApplicationContext):
      List<ViewManager<in Nothing, in Nothing>> = emptyList()
}

/** Challenge-scoped FLAG_SECURE leases. No permissions, capture listeners or image collection. */
class ChallengeCaptureModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context), LifecycleEventListener {
  private val owners = mutableSetOf<String>()
  private var protectedWindow: Window? = null
  private var flagAddedByModule = false
  private var invalidated = false

  init { context.addLifecycleEventListener(this) }

  override fun getName() = "UnibixChallengeCapture"

  private fun clearOwnedWindow() {
    if (flagAddedByModule) protectedWindow?.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
    protectedWindow = null
    flagAddedByModule = false
  }

  private fun applyProtection(): Boolean {
    val activity = context.currentActivity ?: return false
    if (activity.isFinishing || activity.isDestroyed) return false
    val window = activity.window ?: return false
    if (protectedWindow !== window) {
      clearOwnedWindow()
      protectedWindow = window
      flagAddedByModule = (window.attributes.flags and WindowManager.LayoutParams.FLAG_SECURE) == 0
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
    return (window.attributes.flags and WindowManager.LayoutParams.FLAG_SECURE) != 0
  }

  @ReactMethod
  fun newSessionId(promise: Promise) = promise.resolve(UUID.randomUUID().toString())

  @ReactMethod
  fun acquire(owner: String, promise: Promise) {
    UiThreadUtil.runOnUiThread {
      if (invalidated || owner.isBlank() || owner.length > 160) {
        promise.resolve(false)
        return@runOnUiThread
      }
      owners.add(owner)
      try {
        val applied = applyProtection()
        if (!applied) {
          owners.remove(owner)
          if (owners.isEmpty()) clearOwnedWindow()
        }
        promise.resolve(applied)
      } catch (_: Exception) {
        owners.remove(owner)
        if (owners.isEmpty()) clearOwnedWindow()
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun release(owner: String, promise: Promise) {
    UiThreadUtil.runOnUiThread {
      owners.remove(owner)
      if (owners.isEmpty()) clearOwnedWindow()
      promise.resolve(true)
    }
  }

  override fun onHostResume() {
    UiThreadUtil.runOnUiThread {
      if (!invalidated && owners.isNotEmpty()) {
        try { applyProtection() } catch (_: Exception) {}
      }
    }
  }

  // Keep the secure window while backgrounded: the app-switcher preview must
  // not contain active questions. JS removes the lease after the question UI goes away.
  override fun onHostPause() {}

  override fun onHostDestroy() {
    UiThreadUtil.runOnUiThread {
      // A new host can resume the still-live lease; the old window is gone.
      clearOwnedWindow()
    }
  }

  override fun invalidate() {
    context.removeLifecycleEventListener(this)
    UiThreadUtil.runOnUiThread {
      invalidated = true
      owners.clear()
      clearOwnedWindow()
    }
    super.invalidate()
  }
}
