package app.habitly.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat

class AlarmRingingService : Service() {
  private var player: MediaPlayer? = null
  private var activeAlarm: HabitAlarm? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent == null) {
      stopSelf(startId)
      return START_NOT_STICKY
    }

    when (intent.action) {
      ACTION_DISMISS -> {
        val identifier = intent.getStringExtra(AlarmRuntime.EXTRA_IDENTIFIER)
        if (identifier != null) AlarmRuntime.clearSnooze(this, identifier)
        stopRinging(identifier)
        return START_NOT_STICKY
      }
      ACTION_SNOOZE -> {
        val identifier = intent.getStringExtra(AlarmRuntime.EXTRA_IDENTIFIER)
        val alarm = identifier?.let { AlarmRuntime.find(this, it) }
        if (alarm != null &&
          AlarmRuntime.scheduleSnooze(this, alarm, intent.getIntExtra(EXTRA_SNOOZE_MINUTES, 10))
        ) {
          stopRinging(identifier)
        }
        return START_NOT_STICKY
      }
    }

    val alarm = HabitAlarm.fromIntent(intent)
    if (alarm == null) {
      stopSelf(startId)
      return START_NOT_STICKY
    }
    activeAlarm = alarm
    createNotificationChannel()
    startForeground(NOTIFICATION_ID, buildNotification(alarm))
    startRinging(alarm.sound)
    return START_NOT_STICKY
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onDestroy() {
    releasePlayer()
    super.onDestroy()
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT < 26) return
    val manager = getSystemService(NotificationManager::class.java)
    if (manager.getNotificationChannel(CHANNEL_ID) != null) return
    val channel = NotificationChannel(CHANNEL_ID, "Habitly ringing alarms", NotificationManager.IMPORTANCE_HIGH).apply {
      description = "Ongoing habit alarms with snooze and dismiss actions"
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      setSound(null, null)
      enableVibration(true)
      vibrationPattern = longArrayOf(0, 500, 300, 500)
    }
    manager.createNotificationChannel(channel)
  }

  private fun buildNotification(alarm: HabitAlarm): Notification {
    val openIntent = Intent(Intent.ACTION_VIEW, alarmUri(alarm)).apply {
      setPackage(packageName)
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
    }
    val contentIntent = PendingIntent.getActivity(
      this,
      alarm.identifier.hashCode(),
      openIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val builder = NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(appIcon())
      .setContentTitle(alarm.title)
      .setContentText("Your habit alarm is ringing")
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setOngoing(true)
      .setAutoCancel(false)
      .setOnlyAlertOnce(true)
      .setContentIntent(contentIntent)
      .addAction(0, "Snooze", serviceAction(alarm, ACTION_SNOOZE))
      .addAction(0, "Dismiss", serviceAction(alarm, ACTION_DISMISS))
      .addAction(0, "Mark done", markDoneAction(alarm))
    if (Build.VERSION.SDK_INT < 34 ||
      getSystemService(NotificationManager::class.java).canUseFullScreenIntent()
    ) {
      builder.setFullScreenIntent(contentIntent, true)
    }
    return builder.build()
  }

  private fun serviceAction(alarm: HabitAlarm, action: String): PendingIntent =
    PendingIntent.getService(
      this,
      (alarm.identifier + action).hashCode(),
      Intent(this, AlarmRingingService::class.java).apply {
        this.action = action
        putExtra(AlarmRuntime.EXTRA_IDENTIFIER, alarm.identifier)
        if (action == ACTION_SNOOZE) putExtra(EXTRA_SNOOZE_MINUTES, 10)
      },
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

  private fun markDoneAction(alarm: HabitAlarm): PendingIntent {
    val uri = Uri.parse("${alarmUri(alarm)}&complete=1")
    val intent = Intent(Intent.ACTION_VIEW, uri).apply {
      setPackage(packageName)
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
    }
    return PendingIntent.getActivity(
      this,
      (alarm.identifier + ":done").hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun alarmUri(alarm: HabitAlarm): Uri =
    Uri.parse("habitly://alarm/${Uri.encode(alarm.habitId)}?alarmId=${Uri.encode(alarm.identifier)}")

  private fun appIcon(): Int {
    val icon = resources.getIdentifier("notification_icon", "drawable", packageName)
    return if (icon != 0) icon else applicationInfo.icon
  }

  private fun startRinging(sound: String) {
    releasePlayer()
    val rawName = "alarm_${sound.lowercase()}"
    val resource = resources.getIdentifier(rawName, "raw", packageName)
      .takeIf { it != 0 }
      ?: resources.getIdentifier("alarm_classic", "raw", packageName)
    if (resource == 0) return
    player = MediaPlayer().apply {
      setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .build()
      )
      setDataSource(this@AlarmRingingService, Uri.parse("android.resource://$packageName/$resource"))
      isLooping = true
      setOnPreparedListener { it.start() }
      prepareAsync()
    }
  }

  private fun stopRinging(identifier: String?) {
    if (identifier != null && activeAlarm?.identifier != identifier) return
    releasePlayer()
    getSystemService(NotificationManager::class.java).cancel(NOTIFICATION_ID)
    stopForeground(STOP_FOREGROUND_REMOVE)
    activeAlarm = null
    stopSelf()
  }

  private fun releasePlayer() {
    player?.let {
      runCatching { it.stop() }
      it.release()
    }
    player = null
  }

  companion object {
    const val ACTION_START = "app.habitly.mobile.alarm.START"
    const val ACTION_DISMISS = "app.habitly.mobile.alarm.DISMISS"
    const val ACTION_SNOOZE = "app.habitly.mobile.alarm.SNOOZE"
    const val EXTRA_SNOOZE_MINUTES = "habitly.alarm.snooze.minutes"
    private const val CHANNEL_ID = "habitly-ringing-alarms"
    private const val NOTIFICATION_ID = 7801
  }
}
