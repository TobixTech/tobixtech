package com.tobixtech.unibix.test

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.os.Build
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager
import expo.modules.notifications.notifications.model.NotificationContent
import expo.modules.notifications.notifications.model.NotificationRequest
import expo.modules.notifications.notifications.triggers.DateTrigger
import expo.modules.notifications.service.delegates.ExpoSchedulingDelegate
import expo.modules.notifications.service.delegates.SharedPreferencesNotificationsStore
import java.util.UUID
import org.json.JSONObject

class StudySchedulesPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
      listOf(StudySchedulesModule(context))

  override fun createViewManagers(context: ReactApplicationContext):
      List<ViewManager<in Nothing, in Nothing>> = emptyList()
}

/** Scoped access to this app's own Expo schedule store, without its broadcast result round-trip. */
class StudySchedulesModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {
  override fun getName() = "UnibixStudySchedules"

  private fun studyTrigger(request: NotificationRequest): DateTrigger? {
    val trigger = request.trigger as? DateTrigger ?: return null
    return trigger.takeIf {
      it.channelId == "unibix-study-reminders" &&
        request.content.body?.optString("kind") == "unibix-study-reminder"
    }
  }

  @ReactMethod
  fun createClientRequestId(promise: Promise) = promise.resolve(UUID.randomUUID().toString())

  /** Same Expo store, alarms and delivery path; no result broadcast to wait for. */
  @ReactMethod
  fun scheduleStudyReminder(at: Double, promise: Promise) {
    val now = System.currentTimeMillis()
    if (!at.isFinite() || at.toLong() - now <= 1000L || at.toLong() - now > 31L * 24 * 60 * 60 * 1000) {
      promise.resolve(outcome("expired"))
      return
    }
    val identifier = UUID.randomUUID().toString()
    var delegate: ExpoSchedulingDelegate? = null
    try {
      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      val channelId = "unibix-study-reminders"
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        if (manager.getNotificationChannel(channelId) == null) {
          manager.createNotificationChannel(NotificationChannel(channelId, "Study reminders", NotificationManager.IMPORTANCE_DEFAULT))
        }
        if (manager.getNotificationChannel(channelId)?.importance == NotificationManager.IMPORTANCE_NONE) {
          promise.resolve(outcome("permission-denied"))
          return
        }
      }
      if (!manager.areNotificationsEnabled()) {
        promise.resolve(outcome("permission-denied"))
        return
      }
      val content = NotificationContent.Builder()
        .setTitle("UniBix study reminder")
        .setText("It’s time for your planned study session.")
        .setBody(JSONObject().put("kind", "unibix-study-reminder"))
        .setAutoDismiss(true)
        .build()
      delegate = ExpoSchedulingDelegate(context)
      delegate.scheduleNotification(NotificationRequest(identifier, content, DateTrigger(channelId, at.toLong(), false)))
      if (SharedPreferencesNotificationsStore(context).getNotificationRequest(identifier) == null) {
        promise.resolve(outcome(if (at.toLong() <= System.currentTimeMillis()) "expired" else "unavailable"))
      } else {
        promise.resolve(outcome("scheduled", identifier))
      }
    } catch (_: Exception) {
      try { delegate?.removeScheduledNotifications(listOf(identifier)) } catch (_: Exception) {}
      promise.resolve(outcome("unavailable"))
    }
  }

  private fun outcome(kind: String, id: String? = null) = Arguments.createMap().apply {
    putString("kind", kind)
    if (id != null) putString("id", id)
  }

  @ReactMethod
  fun listStudySchedules(promise: Promise) {
    try {
      val rows = Arguments.createArray()
      val store = SharedPreferencesNotificationsStore(context)
      for (request in store.allNotificationRequests) {
        val trigger = studyTrigger(request) ?: continue
        val row = Arguments.createMap()
        row.putString("id", request.identifier)
        row.putDouble("at", trigger.timestamp.toDouble())
        rows.pushMap(row)
      }
      promise.resolve(rows)
    } catch (_: Exception) {
      promise.reject("STUDY_LIST", "Could not read study schedules")
    }
  }

  @ReactMethod
  fun cancelStudySchedule(id: String, promise: Promise) {
    try {
      if (id.isBlank() || id.length > 128) {
        promise.resolve(false)
        return
      }
      val store = SharedPreferencesNotificationsStore(context)
      val request = store.getNotificationRequest(id)
      if (request == null || studyTrigger(request) == null) {
        promise.resolve(false)
        return
      }
      ExpoSchedulingDelegate(context).removeScheduledNotifications(listOf(id))
      promise.resolve(store.getNotificationRequest(id) == null)
    } catch (_: Exception) {
      promise.reject("STUDY_CANCEL", "Could not cancel study schedule")
    }
  }
}
