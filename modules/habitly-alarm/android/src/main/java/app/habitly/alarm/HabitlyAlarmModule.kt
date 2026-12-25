package app.habitly.alarm

import android.app.AlarmManager
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class HabitlyAlarmModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("React context is unavailable")

  override fun definition() = ModuleDefinition {
    Name("HabitlyAlarm")

    Function("isAvailable") {
      true
    }

    Function("getAuthorizationStatus") {
      val alarmManager = context.getSystemService(AlarmManager::class.java)
      Build.VERSION.SDK_INT < 31 || alarmManager.canScheduleExactAlarms()
    }

    Function("requestAuthorization") {
      val alarmManager = context.getSystemService(AlarmManager::class.java)
      Build.VERSION.SDK_INT < 31 || alarmManager.canScheduleExactAlarms()
    }

    Function("isFullScreenIntentAllowed") {
      if (Build.VERSION.SDK_INT < 34) {
        true
      } else {
        context.getSystemService(NotificationManager::class.java).canUseFullScreenIntent()
      }
    }

    Function("openFullScreenIntentSettings") {
      if (Build.VERSION.SDK_INT >= 34) {
        val intent = Intent("android.settings.MANAGE_APP_USE_FULL_SCREEN_INTENT").apply {
          data = Uri.fromParts("package", context.packageName, null)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
      }
    }

    AsyncFunction("syncAlarms") { serializedAlarms: String ->
      AlarmRuntime.sync(context, serializedAlarms)
    }

    Function("cancelAll") {
      AlarmRuntime.cancelAll(context)
    }

    Function("getScheduledAlarmCount") {
      AlarmRuntime.scheduledCount(context)
    }

    Function("dismissAlarm") { identifier: String ->
      val intent = Intent(context, AlarmRingingService::class.java).apply {
        action = AlarmRingingService.ACTION_DISMISS
        putExtra(AlarmRuntime.EXTRA_IDENTIFIER, identifier)
      }
      context.startService(intent)
    }

    Function("snoozeAlarm") { identifier: String, minutes: Int ->
      val intent = Intent(context, AlarmRingingService::class.java).apply {
        action = AlarmRingingService.ACTION_SNOOZE
        putExtra(AlarmRuntime.EXTRA_IDENTIFIER, identifier)
        putExtra(AlarmRingingService.EXTRA_SNOOZE_MINUTES, minutes.coerceIn(1, 60))
      }
      context.startService(intent)
    }

    Function("clearAlarmWindowFlags") {
      appContext.currentActivity?.let { activity ->
        if (Build.VERSION.SDK_INT >= 27) {
          activity.setShowWhenLocked(false)
          activity.setTurnScreenOn(false)
        } else {
          @Suppress("DEPRECATION")
          activity.window.clearFlags(
            android.view.WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
              android.view.WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
          )
        }
      }
    }
  }
}
