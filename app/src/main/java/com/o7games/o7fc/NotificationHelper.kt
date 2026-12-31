package com.o7games.o7fc

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat

object NotificationHelper {
    const val CHANNEL_SESSION = "o7fc_session"
    const val CHANNEL_PULLS = "o7fc_pulls"
    const val CHANNEL_MARKET = "o7fc_market_digest"

    const val NOTIF_ID_SESSION = 7001
    const val NOTIF_ID_PULL = 7002
    const val NOTIF_ID_WASTE = 7003
    const val NOTIF_ID_MARKET = 7004
    const val NOTIF_ID_PRICE_ALERT = 7005
    const val NOTIF_ID_SAFETY = 7006

    const val ACTION_TOGGLE_PAUSE = "com.o7games.o7fc.ACTION_TOGGLE_PAUSE"
    const val ACTION_STOP_RUNNER = "com.o7games.o7fc.ACTION_STOP_RUNNER"

    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = context.getSystemService(NotificationManager::class.java) ?: return

        val sessionChannel = NotificationChannel(
            CHANNEL_SESSION,
            "O7FC Active Runner",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Persistent status while O7FC Auto-SBC runner is active"
        }

        val pullsChannel = NotificationChannel(
            CHANNEL_PULLS,
            "O7FC Special Pulls & Safety Alerts",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Instant alerts for Promo/Hero/Icon pulls, Softban Shield, and Cost-Waste warnings"
            enableVibration(true)
        }

        val marketChannel = NotificationChannel(
            CHANNEL_MARKET,
            "O7FC Market Digest & Price Alerts",
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = "Automated daily market summary and fodder target price alerts"
        }

        nm.createNotificationChannel(sessionChannel)
        nm.createNotificationChannel(pullsChannel)
        nm.createNotificationChannel(marketChannel)
    }

    private fun openMainPendingIntent(context: Context, requestCode: Int): PendingIntent {
        return PendingIntent.getActivity(
            context,
            requestCode,
            Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    fun buildSessionNotification(
        context: Context,
        title: String,
        status: String
    ): Notification {
        ensureChannels(context)
        val pauseIntent = PendingIntent.getBroadcast(
            context,
            1,
            Intent(context, O7FCActionReceiver::class.java).setAction(ACTION_TOGGLE_PAUSE),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val stopIntent = PendingIntent.getBroadcast(
            context,
            2,
            Intent(context, O7FCActionReceiver::class.java).setAction(ACTION_STOP_RUNNER),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(context, CHANNEL_SESSION)
            .setSmallIcon(R.drawable.ic_o7fc_notif)
            .setContentTitle(title)
            .setContentText(status)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(openMainPendingIntent(context, 0))
            .addAction(0, "إيقاف مؤقت", pauseIntent)
            .addAction(0, "إيقاف فوري", stopIntent)
            .build()
    }

    fun updateSessionNotification(context: Context, title: String, status: String) {
        ensureChannels(context)
        val nm = context.getSystemService(NotificationManager::class.java) ?: return
        nm.notify(NOTIF_ID_SESSION, buildSessionNotification(context, title, status))
    }

    fun notifySpecialPull(context: Context, playerName: String, rating: Int, cardType: String) {
        ensureChannels(context)
        val nm = context.getSystemService(NotificationManager::class.java) ?: return
        val notif = NotificationCompat.Builder(context, CHANNEL_PULLS)
            .setSmallIcon(R.drawable.ic_o7fc_notif)
            .setContentTitle("O7FC — كارت مميز طلعلك!")
            .setContentText("$playerName ($rating OVR · $cardType) — الدورة وقفت تلقائياً")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(openMainPendingIntent(context, 10))
            .build()
        nm.notify(NOTIF_ID_PULL, notif)
    }

    fun notifySafetyShield(context: Context, code: String, reason: String) {
        ensureChannels(context)
        val nm = context.getSystemService(NotificationManager::class.java) ?: return
        val notif = NotificationCompat.Builder(context, CHANNEL_PULLS)
            .setSmallIcon(R.drawable.ic_o7fc_notif)
            .setContentTitle("O7FC — درع الحماية (HTTP $code)")
            .setContentText("$reason — تم إيقاف التشغيل تلقائياً لحماية الحساب.")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(openMainPendingIntent(context, 11))
            .build()
        nm.notify(NOTIF_ID_SAFETY, notif)
    }

    fun notifyCostWaste(context: Context, sbcName: String, clubCost: Int, marketCost: Int) {
        ensureChannels(context)
        val nm = context.getSystemService(NotificationManager::class.java) ?: return
        val notif = NotificationCompat.Builder(context, CHANNEL_PULLS)
            .setSmallIcon(R.drawable.ic_o7fc_notif)
            .setContentTitle("O7FC — تنبيه هدر كوينز")
            .setContentText("$sbcName: تكلفة النادي ~$clubCost مقابل ~$marketCost في السوق. الأداة وقفت.")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .build()
        nm.notify(NOTIF_ID_WASTE, notif)
    }

    fun notifyPriceAlert(context: Context, label: String, currentBin: Int, targetBin: Int) {
        ensureChannels(context)
        val nm = context.getSystemService(NotificationManager::class.java) ?: return
        val notif = NotificationCompat.Builder(context, CHANNEL_MARKET)
            .setSmallIcon(R.drawable.ic_o7fc_notif)
            .setContentTitle("O7FC — تنبيه سعر فودر!")
            .setContentText("$label وصل إلى $currentBin كوين (هدفك: ≤ $targetBin كوين)")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(openMainPendingIntent(context, 15))
            .build()
        nm.notify(NOTIF_ID_PRICE_ALERT, notif)
    }

    fun notifyDailyMarketDigest(context: Context, headline: String, body: String) {
        ensureChannels(context)
        val nm = context.getSystemService(NotificationManager::class.java) ?: return
        val notif = NotificationCompat.Builder(context, CHANNEL_MARKET)
            .setSmallIcon(R.drawable.ic_o7fc_notif)
            .setContentTitle("O7FC — ملخص السوق اليومي")
            .setContentText(headline)
            .setStyle(NotificationCompat.BigTextStyle().bigText("$headline\n$body"))
            .setAutoCancel(true)
            .setContentIntent(openMainPendingIntent(context, 20))
            .build()
        nm.notify(NOTIF_ID_MARKET, notif)
    }
}
