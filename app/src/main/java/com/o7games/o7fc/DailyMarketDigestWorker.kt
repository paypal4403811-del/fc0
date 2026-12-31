package com.o7games.o7fc

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.concurrent.TimeUnit

class DailyMarketDigestWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val prefs = applicationContext.getSharedPreferences("o7fc_store", Context.MODE_PRIVATE)
        val coins = prefs.getLong("coin_balance", 100_000L)
        val risk = prefs.getString("risk_profile", "balanced") ?: "balanced"
        val alertsRaw = prefs.getString("price_alerts", "[]") ?: "[]"

        val dayOfWeek = Calendar.getInstance().get(Calendar.DAY_OF_WEEK)
        val (mood, actionLine) = when (dayOfWeek) {
            Calendar.THURSDAY -> "جوائز Rivals — هبوط قصير في الفودر" to
                "فرصة شراء 84–88 في القاع خلال الساعات الجاية قبل نزول تحديات الويك إند."
            Calendar.FRIDAY -> "نزول البرومو الأسبوعي — ذروة فتح الباكات" to
                "راقب هبوط أسعار 83–86 وقت الباكات، وركز على تدوير المكررين والـ Gallery Sets."
            Calendar.SUNDAY -> "نهاية الـ Champs — عرض عالي في السوق" to
                "أفضل وقت تشتري فيه Fodder عالي (87–90) وتجهّزه لتحديات بداية الأسبوع."
            else -> "حركة سوق متوازنة — تركيز على الـ SBCs والـ Evolutions" to
                "بيع أي Fodder سعره عالي واحتفظ بسيولة جاهزة لتحديات النقط."
        }

        val (reservePct, fodderPct, flipsPct) = when (risk.lowercase(Locale.US)) {
            "safe" -> Triple(55, 35, 10)
            "aggressive" -> Triple(25, 40, 35)
            else -> Triple(40, 40, 20)
        }

        val reserveCoins = (coins * reservePct) / 100
        val fodderCoins = (coins * fodderPct) / 100
        val flipsCoins = (coins * flipsPct) / 100

        val alertLabels = mutableListOf<String>()
        runCatching {
            val arr = JSONArray(alertsRaw)
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i)
                val target = obj?.optInt("targetBin", 0) ?: 0
                val rating = obj?.optInt("rating", 0) ?: 0
                if (target > 0 && rating > 0) {
                    alertLabels.add("${rating}≤${target}")
                }
            }
        }

        val timestamp = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US).format(Date())
        val alertsSuffix = if (alertLabels.isNotEmpty()) {
            " · أهداف الفودر المسجلة: ${alertLabels.joinToString(" | ")} (افتح التطبيق لفحص السوق الحي)."
        } else ""
        val summaryBody = "رصيدك: ${formatCoins(coins)} | سيولة: ${formatCoins(reserveCoins)} ($reservePct%) · " +
            "Fodder: ${formatCoins(fodderCoins)} ($fodderPct%) · Flips: ${formatCoins(flipsCoins)} ($flipsPct%). $actionLine$alertsSuffix"

        val digestJson = JSONObject().apply {
            put("updatedAt", timestamp)
            put("mood", mood)
            put("actionLine", actionLine)
            put("coins", coins)
            put("risk", risk)
            put("reserveCoins", reserveCoins)
            put("fodderCoins", fodderCoins)
            put("flipsCoins", flipsCoins)
            put("activeAlerts", alertLabels.size)
        }

        prefs.edit().putString("daily_market_digest", digestJson.toString()).apply()
        NotificationHelper.notifyDailyMarketDigest(applicationContext, mood, summaryBody)
        return Result.success()
    }

    private fun formatCoins(amount: Long): String {
        return when {
            amount >= 1_000_000L -> String.format(Locale.US, "%.2fM", amount / 1_000_000.0)
            amount >= 1_000L -> "${amount / 1_000L}K"
            else -> amount.toString()
        }
    }

    companion object {
        private const val WORK_NAME = "o7fc_daily_market_digest"

        fun scheduleDaily(context: Context, hour: Int, minute: Int) {
            val now = Calendar.getInstance()
            val next = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, hour.coerceIn(0, 23))
                set(Calendar.MINUTE, minute.coerceIn(0, 59))
                set(Calendar.SECOND, 0)
                if (before(now)) add(Calendar.DAY_OF_YEAR, 1)
            }
            val initialDelayMs = (next.timeInMillis - now.timeInMillis).coerceAtLeast(1_000L)

            val req = PeriodicWorkRequestBuilder<DailyMarketDigestWorker>(24, TimeUnit.HOURS)
                .setInitialDelay(initialDelayMs, TimeUnit.MILLISECONDS)
                .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                WORK_NAME,
                ExistingPeriodicWorkPolicy.UPDATE,
                req
            )
        }

        fun runNow(context: Context) {
            val req = OneTimeWorkRequestBuilder<DailyMarketDigestWorker>().build()
            WorkManager.getInstance(context).enqueue(req)
        }
    }
}
