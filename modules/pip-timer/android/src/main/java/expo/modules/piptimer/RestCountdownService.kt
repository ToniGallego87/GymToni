package expo.modules.piptimer

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper

// Cuenta atrás del descanso en la bandeja, como servicio en primer plano.
//
// No es solo para verla: MIUI congela la app a los 5 s de apagar la pantalla y
// RETIENE su alarma hasta encenderla, así que el aviso del final llegaba tarde
// aun con el permiso de alarmas exactas. Con un servicio en primer plano no la
// congela. El aviso del final sigue siendo el de expo-notifications: esto solo
// mantiene viva la app mientras dura el descanso.
class RestCountdownService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private val stop = Runnable { stopSelf() }
  private val stopAlarm = AlarmManager.OnAlarmListener { stopSelf() }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val endAt = intent?.getLongExtra(EXTRA_END_AT, 0L) ?: 0L
    if (intent == null || endAt <= System.currentTimeMillis()) {
      stopSelf()
      return START_NOT_STICKY
    }
    try {
      val notification = buildNotification(intent, endAt)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        startForeground(
          NOTIFICATION_ID,
          notification,
          ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
        )
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
      scheduleStop(endAt)
    } catch (error: Exception) {
      // El sistema no deja: queda el aviso programado, como antes.
      stopSelf()
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    cancelStop()
    super.onDestroy()
  }

  // El final, por dos vías: el Handler no corre con la CPU dormida y la alarma
  // (de tipo "listener": no pide permiso) la despierta.
  private fun scheduleStop(endAt: Long) {
    cancelStop()
    val stopAt = endAt + STOP_MARGIN_MS
    handler.postDelayed(stop, stopAt - System.currentTimeMillis())
    alarms()?.setExact(
      AlarmManager.RTC_WAKEUP, stopAt, "rest-countdown", stopAlarm, handler
    )
  }

  private fun cancelStop() {
    handler.removeCallbacks(stop)
    alarms()?.cancel(stopAlarm)
  }

  private fun alarms() = getSystemService(Context.ALARM_SERVICE) as? AlarmManager

  private fun buildNotification(intent: Intent, endAt: Long): Notification {
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      // Sin sonido ni vibración: el que suena es el aviso del final.
      val channel = NotificationChannel(
        CHANNEL_ID,
        intent.getStringExtra(EXTRA_CHANNEL) ?: CHANNEL_ID,
        NotificationManager.IMPORTANCE_LOW
      )
      channel.setShowBadge(false)
      channel.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      getSystemService(NotificationManager::class.java)
        .createNotificationChannel(channel)
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this).setPriority(Notification.PRIORITY_LOW)
    }
    builder
      .setSmallIcon(smallIcon())
      .setContentTitle(intent.getStringExtra(EXTRA_TITLE))
      .setContentText(intent.getStringExtra(EXTRA_TEXT))
      .setColor(intent.getIntExtra(EXTRA_COLOR, 0))
      .setWhen(endAt)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setChronometerCountDown(true)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(CATEGORY_STOPWATCH)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setContentIntent(openApp())
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      // Desde ya: por defecto Android espera 10 s a enseñarla.
      builder.setForegroundServiceBehavior(
        Notification.FOREGROUND_SERVICE_IMMEDIATE
      )
    }
    return builder.build()
  }

  // El icono de los avisos de la app, el mismo que usa expo-notifications.
  private fun smallIcon(): Int {
    val info = packageManager.getApplicationInfo(
      packageName, PackageManager.GET_META_DATA
    )
    val icon = info.metaData
      ?.getInt("expo.modules.notifications.default_notification_icon", 0) ?: 0
    return if (icon != 0) icon else info.icon
  }

  private fun openApp(): PendingIntent? {
    val launch = packageManager.getLaunchIntentForPackage(packageName)
      ?: return null
    return PendingIntent.getActivity(
      this, 0, launch,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  companion object {
    private const val CHANNEL_ID = "rest-countdown"
    private const val NOTIFICATION_ID = 7301
    // `Notification.CATEGORY_STOPWATCH` es de API 31; el valor vale en todas.
    private const val CATEGORY_STOPWATCH = "stopwatch"
    // Un segundo de más: que la alarma del aviso salte con la app aún viva.
    private const val STOP_MARGIN_MS = 1000L

    private const val EXTRA_END_AT = "endAt"
    private const val EXTRA_TITLE = "title"
    private const val EXTRA_TEXT = "text"
    private const val EXTRA_CHANNEL = "channel"
    private const val EXTRA_COLOR = "color"

    fun start(
      context: Context, endAt: Long, title: String, text: String,
      channel: String, color: Int
    ) {
      // `startService` y no `startForegroundService`: siempre arranca con la app
      // delante, y así cortar el descanso al instante no lanza.
      context.startService(
        Intent(context, RestCountdownService::class.java)
          .putExtra(EXTRA_END_AT, endAt)
          .putExtra(EXTRA_TITLE, title)
          .putExtra(EXTRA_TEXT, text)
          .putExtra(EXTRA_CHANNEL, channel)
          .putExtra(EXTRA_COLOR, color)
      )
    }

    fun stop(context: Context) {
      context.stopService(Intent(context, RestCountdownService::class.java))
    }
  }
}
