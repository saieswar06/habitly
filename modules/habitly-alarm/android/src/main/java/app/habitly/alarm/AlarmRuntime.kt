package app.habitly.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

internal data class HabitAlarm(
  val identifier: String,
  val habitId: String,
  val title: String,
  val weekday: Int,
  val hour: Int,
  val minute: Int,
  val sound: String
) {
  fun toJson(): JSONObject = JSONObject()
    .put("identifier", identifier)
    .put("habitId", habitId)
    .put("title", title)
    .put("weekday", weekday)
    .put("hour", hour)
    .put("minute", minute)
    .put("sound", sound)

  companion object {
    fun fromJson(value: JSONObject): HabitAlarm? {
      val identifier = value.optString("identifier")
      val habitId = value.optString("habitId")
      val title = value.optString("title")
      val weekday = value.optInt("weekday", -1)
      val timeParts = value.optString("time").split(":")
      val hour = value.optInt("hour", timeParts.getOrNull(0)?.toIntOrNull() ?: -1)
      val minute = value.optInt("minute", timeParts.getOrNull(1)?.toIntOrNull() ?: -1)
      val sound = value.optString("sound", "classic")
      if (identifier.isBlank() || habitId.isBlank() || title.isBlank()) return null
      if (weekday !in 0..6 || hour !in 0..23 || minute !in 0..59) return null
      return HabitAlarm(identifier, habitId, title, weekday, hour, minute, sound)
    }

    fun fromIntent(intent: Intent): HabitAlarm? {
      val json = intent.getStringExtra(AlarmRuntime.EXTRA_ALARM_JSON) ?: return null
      return runCatching { fromJson(JSONObject(json)) }.getOrNull()
    }
  }
}

internal object AlarmRuntime {
  const val EXTRA_IDENTIFIER = "habitly.alarm.identifier"
  const val EXTRA_ALARM_JSON = "habitly.alarm.json"
  const val EXTRA_SNOOZE = "habitly.alarm.snooze"

  private const val PREFS_NAME = "habitly.native.alarms"
  private const val IDS_KEY = "identifiers"
  private const val SNOOZE_IDS_KEY = "snoozeIdentifiers"
  private const val ACTION_TRIGGER = "app.habitly.mobile.ALARM_TRIGGER"
  private const val SNOOZE_SUFFIX = ":snooze"

  fun sync(context: Context, serializedAlarms: String): Boolean {
    val alarms = try {
      val json = JSONArray(serializedAlarms)
      val parsed = mutableListOf<HabitAlarm>()
      for (index in 0 until json.length()) {
        val value = json.optJSONObject(index) ?: return false
        parsed.add(HabitAlarm.fromJson(value) ?: return false)
      }
      if (parsed.map { it.identifier }.toSet().size != parsed.size) return false
      parsed
    } catch (_: Exception) {
      return false
    }

    cancelAll(context)
    if (alarms.isEmpty()) return true

    val alarmManager = context.getSystemService(AlarmManager::class.java)
    if (Build.VERSION.SDK_INT >= 31 && !alarmManager.canScheduleExactAlarms()) return false

    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val ids = alarms.map { it.identifier }.toSet()
    val editor = prefs.edit().putStringSet(IDS_KEY, ids)
    alarms.forEach { alarm ->
      editor.putString(alarm.identifier, alarm.toJson().toString())
    }
    editor.apply()
    try {
      alarms.forEach { alarm ->
        if (!scheduleNext(context, alarm, System.currentTimeMillis())) {
          cancelAll(context)
          return false
        }
      }
    } catch (_: SecurityException) {
      cancelAll(context)
      return false
    } catch (_: RuntimeException) {
      cancelAll(context)
      return false
    }
    return true
  }

  fun cancelAll(context: Context) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val identifiers = prefs.getStringSet(IDS_KEY, emptySet()).orEmpty().toList()
    val snoozeIdentifiers = prefs.getStringSet(SNOOZE_IDS_KEY, emptySet()).orEmpty().toList()
    identifiers.forEach { identifier ->
      val saved = prefs.getString(identifier, null)
      val alarm = saved?.let { runCatching { HabitAlarm.fromJson(JSONObject(it)) }.getOrNull() }
      if (alarm != null) {
        cancel(context, alarm)
      }
    }
    snoozeIdentifiers.forEach { identifier ->
      val saved = prefs.getString(identifier, null)
      val alarm = saved?.let { runCatching { HabitAlarm.fromJson(JSONObject(it)) }.getOrNull() }
      if (alarm != null) cancelSnooze(context, alarm)
    }
    prefs.edit().clear().apply()
  }

  fun scheduledCount(context: Context): Int =
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .getStringSet(IDS_KEY, emptySet())
      .orEmpty()
      .size

  fun reschedulePersisted(context: Context) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.getStringSet(IDS_KEY, emptySet()).orEmpty().forEach { identifier ->
      val saved = prefs.getString(identifier, null) ?: return@forEach
      val alarm = runCatching { HabitAlarm.fromJson(JSONObject(saved)) }.getOrNull() ?: return@forEach
      scheduleNext(context, alarm, System.currentTimeMillis())
    }
  }

  fun scheduleNext(context: Context, alarm: HabitAlarm, afterMillis: Long): Boolean {
    val alarmManager = context.getSystemService(AlarmManager::class.java)
    if (Build.VERSION.SDK_INT >= 31 && !alarmManager.canScheduleExactAlarms()) return false

    val target = Calendar.getInstance().apply {
      timeInMillis = afterMillis
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
      val today = get(Calendar.DAY_OF_WEEK) - Calendar.SUNDAY
      var offset = (alarm.weekday - today + 7) % 7
      set(Calendar.HOUR_OF_DAY, alarm.hour)
      set(Calendar.MINUTE, alarm.minute)
      if (offset > 0) add(Calendar.DAY_OF_YEAR, offset)
      if (timeInMillis <= afterMillis) add(Calendar.DAY_OF_YEAR, 7)
    }

    val triggerIntent = alarmIntent(context, alarm, ACTION_TRIGGER)
    val triggerPendingIntent = PendingIntent.getBroadcast(
      context,
      alarm.identifier.hashCode(),
      triggerIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val showPendingIntent = openAlarmPendingIntent(context, alarm)
    alarmManager.setAlarmClock(
      AlarmManager.AlarmClockInfo(target.timeInMillis, showPendingIntent),
      triggerPendingIntent
    )
    return true
  }

  fun scheduleSnooze(context: Context, alarm: HabitAlarm, minutes: Int): Boolean {
    val alarmManager = context.getSystemService(AlarmManager::class.java)
    if (Build.VERSION.SDK_INT >= 31 && !alarmManager.canScheduleExactAlarms()) return false
    val snoozeAlarm = alarm.copy(identifier = alarm.identifier + SNOOZE_SUFFIX)
    val intent = alarmIntent(context, snoozeAlarm, ACTION_TRIGGER)
      .putExtra(EXTRA_IDENTIFIER, alarm.identifier)
      .putExtra(EXTRA_SNOOZE, true)
    val pendingIntent = PendingIntent.getBroadcast(
      context,
      snoozeAlarm.identifier.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val triggerAt = System.currentTimeMillis() + minutes * 60_000L
    try {
      alarmManager.setAlarmClock(
        AlarmManager.AlarmClockInfo(triggerAt, openAlarmPendingIntent(context, alarm)),
        pendingIntent
      )
    } catch (_: SecurityException) {
      return false
    }
    val snoozes = prefs.getStringSet(SNOOZE_IDS_KEY, emptySet()).orEmpty().toMutableSet()
    snoozes.add(alarm.identifier)
    prefs.edit().putStringSet(SNOOZE_IDS_KEY, snoozes).apply()
    return true
  }

  fun find(context: Context, identifier: String): HabitAlarm? {
    val saved = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .getString(identifier, null) ?: return null
    return runCatching { HabitAlarm.fromJson(JSONObject(saved)) }.getOrNull()
  }

  fun clearSnooze(context: Context, identifier: String) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val alarm = find(context, identifier) ?: return
    cancelSnooze(context, alarm)
    val snoozes = prefs.getStringSet(SNOOZE_IDS_KEY, emptySet()).orEmpty().toMutableSet()
    snoozes.remove(identifier)
    prefs.edit().putStringSet(SNOOZE_IDS_KEY, snoozes).apply()
  }

  fun clearSnoozeAfterDelivery(context: Context, identifier: String) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val snoozes = prefs.getStringSet(SNOOZE_IDS_KEY, emptySet()).orEmpty().toMutableSet()
    if (snoozes.remove(identifier)) prefs.edit().putStringSet(SNOOZE_IDS_KEY, snoozes).apply()
  }

  private fun cancel(context: Context, alarm: HabitAlarm) {
    val intent = alarmIntent(context, alarm, ACTION_TRIGGER)
    val pendingIntent = PendingIntent.getBroadcast(
      context,
      alarm.identifier.hashCode(),
      intent,
      PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
    )
    if (pendingIntent != null) {
      context.getSystemService(AlarmManager::class.java).cancel(pendingIntent)
      pendingIntent.cancel()
    }
  }

  private fun cancelSnooze(context: Context, alarm: HabitAlarm) {
    val snoozeAlarm = alarm.copy(identifier = alarm.identifier + SNOOZE_SUFFIX)
    val pendingIntent = PendingIntent.getBroadcast(
      context,
      snoozeAlarm.identifier.hashCode(),
      alarmIntent(context, snoozeAlarm, ACTION_TRIGGER),
      PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
    )
    if (pendingIntent != null) {
      context.getSystemService(AlarmManager::class.java).cancel(pendingIntent)
      pendingIntent.cancel()
    }
  }

  private fun alarmIntent(context: Context, alarm: HabitAlarm, action: String): Intent =
    Intent(context, AlarmReceiver::class.java).apply {
      this.action = action
      data = Uri.parse("habitly-alarm://${Uri.encode(alarm.identifier)}")
      putExtra(EXTRA_IDENTIFIER, alarm.identifier)
      putExtra(EXTRA_ALARM_JSON, alarm.toJson().toString())
    }

  private fun openAlarmPendingIntent(context: Context, alarm: HabitAlarm): PendingIntent {
    val uri = Uri.parse(
      "habitly://alarm/${Uri.encode(alarm.habitId)}?alarmId=${Uri.encode(alarm.identifier)}"
    )
    val intent = Intent(Intent.ACTION_VIEW, uri).apply {
      setPackage(context.packageName)
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
    }
    return PendingIntent.getActivity(
      context,
      alarm.identifier.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }
}

class AlarmReceiver : android.content.BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val identifier = intent.getStringExtra(AlarmRuntime.EXTRA_IDENTIFIER) ?: return
    val isSnooze = intent.getBooleanExtra(AlarmRuntime.EXTRA_SNOOZE, false)
    val alarm = HabitAlarm.fromIntent(intent)?.copy(identifier = identifier)
      ?: AlarmRuntime.find(context, identifier)
      ?: return
    if (isSnooze) {
      AlarmRuntime.clearSnoozeAfterDelivery(context, identifier)
    } else {
      AlarmRuntime.scheduleNext(context, alarm, System.currentTimeMillis())
    }
    val serviceIntent = Intent(context, AlarmRingingService::class.java).apply {
      action = AlarmRingingService.ACTION_START
      putExtra(AlarmRuntime.EXTRA_ALARM_JSON, alarm.toJson().toString())
    }
    androidx.core.content.ContextCompat.startForegroundService(context, serviceIntent)
  }
}

class AlarmRescheduleReceiver : android.content.BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    AlarmRuntime.reschedulePersisted(context)
  }
}
