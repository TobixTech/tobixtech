package com.tobixtech.unibix.test

import android.graphics.Rect
import android.os.Build
import android.view.View
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.uimanager.ViewManager

class ChatInsetsPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
      listOf(ChatInsetsModule(context))

  override fun createViewManagers(context: ReactApplicationContext):
      List<ViewManager<in Nothing, in Nothing>> = emptyList()
}

/** Returns only keyboard geometry, not keyboard text or activity contents. */
class ChatInsetsModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {
  override fun getName() = "UnibixChatInsets"

  @ReactMethod
  fun readKeyboardOverlap(promise: Promise) {
    UiThreadUtil.runOnUiThread {
      try {
        val activity = context.currentActivity
        val decor = activity?.window?.decorView
        val content = activity?.findViewById<View>(android.R.id.content)
        if (activity == null || decor == null || content == null || !content.isAttachedToWindow) {
          promise.resolve(null)
          return@runOnUiThread
        }
        val insets = ViewCompat.getRootWindowInsets(decor)
        if (insets == null) {
          promise.resolve(null)
          return@runOnUiThread
        }
        val ime = WindowInsetsCompat.Type.ime()
        val visible = insets.isVisible(ime)
        val position = IntArray(2)
        content.getLocationOnScreen(position)
        val contentBottom = position[1] + content.height
        val keyboardTop = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
          activity.windowManager.currentWindowMetrics.bounds.bottom - insets.getInsets(ime).bottom
        } else {
          val frame = Rect()
          decor.getWindowVisibleDisplayFrame(frame)
          frame.bottom
        }
        val overlap = if (visible) (contentBottom - keyboardTop).coerceIn(0, content.height) else 0
        val density = decor.resources.displayMetrics.density
        val reply = Arguments.createMap()
        reply.putBoolean("visible", visible)
        reply.putDouble("overlap", overlap.toDouble() / density)
        promise.resolve(reply)
      } catch (_: Exception) {
        promise.resolve(null)
      }
    }
  }
}
