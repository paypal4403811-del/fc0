package com.o7games.o7fc

import android.Manifest
import android.annotation.SuppressLint
import android.app.PictureInPictureParams
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.util.Rational
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowCompat
import androidx.lifecycle.Lifecycle
import com.o7games.o7fc.databinding.ActivityMainBinding
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding
    private var mainWebView: WebView? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var lastBackPressMs: Long = 0L
    private var renderCrashCount: Int = 0
    private var isWebViewPendingRecovery: Boolean = false
    private var currentPriceSheetUrl: String = ""
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private val prefs by lazy {
        getSharedPreferences("o7fc_store", Context.MODE_PRIVATE)
    }

    private val notifPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)
        activeInstance = WeakReference(this)

        setupEdgeToEdgeInsets()
        NotificationHelper.ensureChannels(this)
        requestNotificationPermissionIfNeeded()
        DailyMarketDigestWorker.scheduleDaily(this, 20, 5)
        prefetchRemoteSelectors()
        prefetchRemotePricesIfStale()

        setupBackHandler()
        setupOledControls()
        setupPriceSheetControls()
        createAndAttachMainWebView(EA_WEB_APP_URL)
    }

    override fun onResume() {
        super.onResume()
        if (isWebViewPendingRecovery) {
            isWebViewPendingRecovery = false
            createAndAttachMainWebView(EA_WEB_APP_URL)
        }
    }

    private fun setupEdgeToEdgeInsets() {
        ViewCompat.setOnApplyWindowInsetsListener(binding.rootContainer) { view, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime()
            )
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            windowInsets
        }
    }

    private fun setupBackHandler() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (binding.priceSheetOverlay.visibility == View.VISIBLE) {
                    closePriceSheetInternal()
                    return
                }
                if (binding.oledSaverOverlay.visibility == View.VISIBLE) {
                    binding.oledSaverOverlay.visibility = View.GONE
                    return
                }
                val wv = mainWebView
                if (wv == null) {
                    moveTaskToBack(true)
                    return
                }
                val currentUrl = wv.url
                if (!isEaWebAppUrl(currentUrl)) {
                    if (wv.canGoBack()) {
                        wv.goBack()
                    } else {
                        moveTaskToBack(true)
                    }
                    return
                }
                // On EA Web App SPA: NEVER call webView.goBack() (it reloads/restarts EA!).
                wv.evaluateJavascript(
                    "(function(){ try { if(window.O7FC && typeof window.O7FC.handleBack === 'function'){ return window.O7FC.handleBack(); } } catch(e){} return 'root'; })()"
                ) { res ->
                    if (res == "\"handled\"") return@evaluateJavascript
                    val now = System.currentTimeMillis()
                    if (now - lastBackPressMs < 2200L) {
                        moveTaskToBack(true)
                    } else {
                        lastBackPressMs = now
                        Toast.makeText(
                            this@MainActivity,
                            "اضغط رجوع مرة تانية للخروج (التطبيق شغال بدون إعادة تحميل)",
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                }
            }
        })
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    private fun prefetchRemoteSelectors() {
        val remoteUrl = prefs.getString("remote_selectors_url", "")?.trim().orEmpty()
        if (remoteUrl.isEmpty() || !remoteUrl.startsWith("https://")) return
        scope.launch {
            runCatching {
                val conn = (URL(remoteUrl).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 5000
                    readTimeout = 5000
                    requestMethod = "GET"
                }
                if (conn.responseCode == 200) {
                    val body = conn.inputStream.bufferedReader().use { it.readText() }
                    JSONObject(body)
                    prefs.edit().putString("cached_remote_selectors", body).apply()
                }
                conn.disconnect()
            }
        }
    }

    private fun prefetchRemotePricesIfStale(force: Boolean = false) {
        val remoteUrl = prefs.getString("remote_prices_url", "")?.trim().orEmpty()
        if (remoteUrl.isEmpty() || !remoteUrl.startsWith("https://")) return
        val lastTs = prefs.getLong("cached_remote_prices_ts", 0L)
        val ageMs = System.currentTimeMillis() - lastTs
        if (!force && ageMs < PRICE_CACHE_TTL_MS && !prefs.getString("cached_remote_prices", "").isNullOrBlank()) {
            return
        }
        scope.launch {
            runCatching {
                val conn = (URL(remoteUrl).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 8000
                    readTimeout = 10000
                    requestMethod = "GET"
                    setRequestProperty("Accept", "application/json")
                    setRequestProperty("User-Agent", "O7FC-Android/8.0")
                }
                if (conn.responseCode == 200) {
                    val raw = conn.inputStream.bufferedReader().use { it.readText() }.trim()
                    val normalized = normalizePricesPayload(raw)
                    val now = System.currentTimeMillis()
                    prefs.edit()
                        .putString("cached_remote_prices", normalized)
                        .putLong("cached_remote_prices_ts", now)
                        .apply()
                    runOnUiThread {
                        val quoted = JSONObject.quote(normalized)
                        mainWebView?.evaluateJavascript(
                            "window.O7FCApi && window.O7FCApi.onRemotePricesLoaded && window.O7FCApi.onRemotePricesLoaded($quoted, $now);",
                            null
                        )
                    }
                }
                conn.disconnect()
            }
        }
    }

    private fun normalizePricesPayload(raw: String): String {
        val out = JSONObject()
        if (raw.startsWith("[")) {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val id = o.optString("defId", o.optString("maskedDefId", o.optString("id", ""))).trim()
                val p = o.optInt("price", o.optInt("bin", o.optInt("lcPrice", 0)))
                if (id.isNotEmpty() && p > 0) out.put(id, p)
            }
            return out.toString()
        }
        val root = JSONObject(raw)
        val mapObj = root.optJSONObject("prices") ?: root.optJSONObject("data") ?: root
        val keys = mapObj.keys()
        while (keys.hasNext()) {
            val k = keys.next()
            val v = mapObj.opt(k)
            val price = when (v) {
                is Number -> v.toInt()
                is JSONObject -> v.optInt("price", v.optInt("bin", v.optInt("LCPrice", 0)))
                is String -> v.replace(",", "").toIntOrNull() ?: 0
                else -> 0
            }
            if (price > 0) out.put(k, price)
        }
        return out.toString()
    }

    private fun resolveSelectorsJson(): String {
        val cached = prefs.getString("cached_remote_selectors", "")?.trim().orEmpty()
        if (cached.isNotEmpty()) {
            runCatching {
                JSONObject(cached)
                return cached
            }
        }
        return assets.open("selectors.json").bufferedReader().use { it.readText() }
    }

    private fun isEaWebAppUrl(url: String?): Boolean {
        if (url.isNullOrBlank()) return false
        val lower = url.lowercase(Locale.US)
        val isEaWebApp = lower.contains("ea.com/ea-sports-fc/ultimate-team/web-app") ||
            lower.contains("ea.com/fifa/ultimate-team/web-app")
        val isAuthPage = lower.contains("signin.ea.com") ||
            lower.contains("accounts.ea.com") ||
            lower.contains("/connect/auth") ||
            lower.contains("/login")
        return isEaWebApp && !isAuthPage
    }

    private fun isAllowedPriceSheetUrl(url: String): Boolean {
        val lower = url.lowercase(Locale.US).trim()
        return lower.startsWith("https://www.futbin.com") ||
            lower.startsWith("https://futbin.com") ||
            lower.startsWith("https://www.fut.gg") ||
            lower.startsWith("https://fut.gg") ||
            lower.startsWith("https://www.futwiz.com") ||
            lower.startsWith("https://www.easysbc.io")
    }

    private fun setupOledControls() {
        binding.btnOledWake.setOnClickListener {
            binding.oledSaverOverlay.visibility = View.GONE
        }
        binding.btnOledPause.setOnClickListener {
            evaluateControl("togglePause")
        }
        binding.btnOledStop.setOnClickListener {
            binding.oledSaverOverlay.visibility = View.GONE
            evaluateControl("stopAll")
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupPriceSheetControls() {
        binding.priceSheetWebView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            userAgentString = MOBILE_USER_AGENT
        }
        binding.priceSheetWebView.webChromeClient = WebChromeClient()
        binding.priceSheetWebView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val u = request?.url?.toString().orEmpty()
                return !u.startsWith("https://")
            }
        }
        binding.btnPriceSheetClose.setOnClickListener { closePriceSheetInternal() }
        binding.btnPriceSheetExternal.setOnClickListener {
            if (currentPriceSheetUrl.isNotBlank()) openUrlExternally(currentPriceSheetUrl)
        }
    }

    private fun openPriceSheetInternal(url: String, title: String) {
        val clean = url.trim()
        if (!isAllowedPriceSheetUrl(clean)) {
            openUrlExternally(clean)
            return
        }
        currentPriceSheetUrl = clean
        binding.priceSheetTitle.text = title.ifBlank { getString(R.string.price_sheet_title) }
        binding.priceSheetOverlay.visibility = View.VISIBLE
        binding.priceSheetWebView.loadUrl(clean)
    }

    private fun closePriceSheetInternal() {
        binding.priceSheetOverlay.visibility = View.GONE
        binding.priceSheetWebView.stopLoading()
    }

    private fun destroyMainWebView() {
        val old = mainWebView ?: return
        mainWebView = null
        runCatching {
            (old.parent as? ViewGroup)?.removeView(old)
            old.stopLoading()
            old.removeJavascriptInterface("O7FCNative")
            old.destroy()
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun createAndAttachMainWebView(initialUrl: String) {
        destroyMainWebView()
        val wv = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }
        mainWebView = wv
        binding.webViewContainer.removeAllViews()
        binding.webViewContainer.addView(wv)

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(wv, true)

        wv.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            useWideViewPort = true
            loadWithOverviewMode = true
            setSupportZoom(true)
            builtInZoomControls = false
            userAgentString = MOBILE_USER_AGENT
        }

        wv.addJavascriptInterface(O7FCBridge(), "O7FCNative")
        wv.webChromeClient = WebChromeClient()
        wv.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val target = request?.url?.toString().orEmpty()
                if (isAllowedPriceSheetUrl(target)) {
                    openPriceSheetInternal(target, "أسعار السوق الحية")
                    return true
                }
                return false
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (isEaWebAppUrl(url)) {
                    renderCrashCount = 0
                    injectO7FCAssets()
                }
            }

            override fun onRenderProcessGone(view: WebView?, detail: RenderProcessGoneDetail?): Boolean {
                runOnUiThread {
                    binding.oledSaverOverlay.visibility = View.GONE
                    releaseWakeLock()
                    destroyMainWebView()
                    if (renderCrashCount >= MAX_RENDER_CRASHES) {
                        Toast.makeText(
                            this@MainActivity,
                            "توقفت صفحة المتصفح — أعد فتح O7FC للمتابعة.",
                            Toast.LENGTH_LONG
                        ).show()
                        return@runOnUiThread
                    }
                    renderCrashCount++
                    if (lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
                        createAndAttachMainWebView(EA_WEB_APP_URL)
                    } else {
                        isWebViewPendingRecovery = true
                    }
                }
                return true
            }
        }

        wv.loadUrl(initialUrl)
    }

    private fun openUrlExternally(url: String) {
        val clean = url.trim()
        if (!clean.startsWith("https://") && !clean.startsWith("http://")) return
        runCatching {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(clean)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
        }
    }

    private fun injectO7FCAssets() = runCatching {
        val wv = mainWebView ?: return@runCatching
        val css = assets.open("o7fc_ui.css").bufferedReader().use { it.readText() }
        val selectors = resolveSelectorsJson()
        val solverJs = assets.open("o7fc_solver.js").bufferedReader().use { it.readText() }
        val apiJs = assets.open("o7fc_api.js").bufferedReader().use { it.readText() }
        val runnerJs = assets.open("o7fc_runner.js").bufferedReader().use { it.readText() }
        val uiJs = assets.open("o7fc_ui.js").bufferedReader().use { it.readText() }

        val encodedCss = JSONObject.quote(css)
        val bootstrap = """
            (function() {
                if (window.__O7FC_BOOTSTRAPPED_V6__) return;
                window.__O7FC_BOOTSTRAPPED_V6__ = true;
                var oldStyle = document.getElementById('o7fc-injected-css');
                if (oldStyle) oldStyle.remove();
                var style = document.createElement('style');
                style.id = 'o7fc-injected-css';
                style.textContent = $encodedCss;
                document.head.appendChild(style);
                window.__O7FC_DEFAULT_SELECTORS__ = $selectors;
            })();
        """.trimIndent()

        wv.evaluateJavascript(bootstrap, null)
        wv.evaluateJavascript(solverJs, null)
        wv.evaluateJavascript(apiJs, null)
        wv.evaluateJavascript(runnerJs, null)
        wv.evaluateJavascript(uiJs, null)
    }.onFailure { it.printStackTrace() }

    fun evaluateControl(command: String) {
        runOnUiThread {
            val safeCmd = command.replace("'", "")
            mainWebView?.evaluateJavascript(
                "window.O7FC && window.O7FC.control('$safeCmd');",
                null
            )
        }
    }

    private fun triggerVibration(durationMs: Long) {
        runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
                vm.defaultVibrator.vibrate(
                    VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE)
                )
            } else {
                @Suppress("DEPRECATION")
                val v = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    v.vibrate(VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE))
                } else {
                    @Suppress("DEPRECATION")
                    v.vibrate(durationMs)
                }
            }
        }
    }

    override fun onDestroy() {
        if (activeInstance?.get() === this) activeInstance = null
        releaseWakeLock()
        destroyMainWebView()
        runCatching { binding.priceSheetWebView.destroy() }
        scope.cancel()
        super.onDestroy()
    }

    private fun acquireWakeLock() {
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        if (wakeLock?.isHeld == true) return
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "O7FC::RunnerWakeLock").apply {
            acquire(2 * 60 * 60 * 1000L)
        }
    }

    private fun releaseWakeLock() {
        window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        wakeLock?.let { if (it.isHeld) it.release() }
        wakeLock = null
    }

    inner class O7FCBridge {
        @JavascriptInterface
        fun saveConfig(key: String, jsonValue: String) {
            prefs.edit().putString(key, jsonValue).apply()
        }

        @JavascriptInterface
        fun loadConfig(key: String): String {
            return prefs.getString(key, "") ?: ""
        }

        @JavascriptInterface
        fun updateCoinBalance(coinsRaw: String, riskProfile: String) {
            val coins = coinsRaw.toDoubleOrNull()?.toLong()?.coerceAtLeast(0L) ?: 0L
            prefs.edit()
                .putLong("coin_balance", coins)
                .putString("risk_profile", riskProfile)
                .apply()
        }

        @JavascriptInterface
        fun startForegroundSession(title: String, status: String) {
            runOnUiThread { acquireWakeLock() }
            val intent = Intent(this@MainActivity, O7FCForegroundService::class.java).apply {
                action = O7FCForegroundService.ACTION_UPDATE
                putExtra(O7FCForegroundService.EXTRA_TITLE, title)
                putExtra(O7FCForegroundService.EXTRA_STATUS, status)
            }
            ContextCompat.startForegroundService(this@MainActivity, intent)
        }

        @JavascriptInterface
        fun updateSessionStatus(step: String, completed: Int, limit: Int) {
            val status = "$completed / $limit — $step"
            runOnUiThread {
                binding.oledStatusText.text = "$completed / $limit"
                binding.oledStepText.text = step
            }
            NotificationHelper.updateSessionNotification(
                this@MainActivity,
                "O7FC v8.0 PRO · Auto-SBC",
                status
            )
        }

        @JavascriptInterface
        fun stopForegroundSession() {
            runOnUiThread {
                binding.oledSaverOverlay.visibility = View.GONE
                releaseWakeLock()
            }
            val intent = Intent(this@MainActivity, O7FCForegroundService::class.java)
                .setAction(O7FCForegroundService.ACTION_STOP)
            startService(intent)
        }

        @JavascriptInterface
        fun setOledSaver(enabled: Boolean) {
            runOnUiThread {
                binding.oledSaverOverlay.visibility = if (enabled) View.VISIBLE else View.GONE
                if (enabled) acquireWakeLock()
            }
        }

        @JavascriptInterface
        fun enterPipMode() {
            runOnUiThread {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    val params = PictureInPictureParams.Builder()
                        .setAspectRatio(Rational(9, 16))
                        .build()
                    enterPictureInPictureMode(params)
                }
            }
        }

        @JavascriptInterface
        fun requestBatteryExemption() {
            runOnUiThread {
                val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
                if (!pm.isIgnoringBatteryOptimizations(packageName)) {
                    val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                        data = Uri.parse("package:$packageName")
                    }
                    startActivity(intent)
                }
            }
        }

        @JavascriptInterface
        fun notifySpecialPull(playerName: String, rating: Int, cardType: String) {
            triggerVibration(320L)
            NotificationHelper.notifySpecialPull(this@MainActivity, playerName, rating, cardType)
        }

        @JavascriptInterface
        fun notifySafetyShield(code: String, reason: String) {
            triggerVibration(500L)
            NotificationHelper.notifySafetyShield(this@MainActivity, code, reason)
        }

        @JavascriptInterface
        fun notifyCostWaste(sbcName: String, clubCost: Int, marketCost: Int) {
            NotificationHelper.notifyCostWaste(this@MainActivity, sbcName, clubCost, marketCost)
        }

        @JavascriptInterface
        fun notifyPriceAlert(label: String, currentBin: Int, targetBin: Int) {
            triggerVibration(250L)
            NotificationHelper.notifyPriceAlert(this@MainActivity, label, currentBin, targetBin)
        }

        @JavascriptInterface
        fun vibrateAlert(durationMs: Int) {
            triggerVibration(durationMs.coerceIn(40, 1000).toLong())
        }

        @JavascriptInterface
        fun openExternalUrl(url: String) {
            runOnUiThread { openUrlExternally(url) }
        }

        @JavascriptInterface
        fun openPriceSheet(url: String, title: String) {
            runOnUiThread { openPriceSheetInternal(url, title) }
        }

        @JavascriptInterface
        fun closePriceSheet() {
            runOnUiThread { closePriceSheetInternal() }
        }

        @JavascriptInterface
        fun setRemotePricesUrl(url: String) {
            val clean = url.trim()
            prefs.edit().putString("remote_prices_url", clean).apply()
            if (clean.isEmpty()) {
                prefs.edit().remove("cached_remote_prices").remove("cached_remote_prices_ts").apply()
            } else {
                prefetchRemotePricesIfStale(force = true)
            }
        }

        @JavascriptInterface
        fun getRemotePricesUrl(): String {
            return prefs.getString("remote_prices_url", "") ?: ""
        }

        @JavascriptInterface
        fun refreshRemotePrices() {
            prefetchRemotePricesIfStale(force = true)
        }

        @JavascriptInterface
        fun getCachedRemotePrices(): String {
            val json = prefs.getString("cached_remote_prices", "{}") ?: "{}"
            val ts = prefs.getLong("cached_remote_prices_ts", 0L)
            return JSONObject().apply {
                put("prices", runCatching { JSONObject(json) }.getOrElse { JSONObject() })
                put("updatedAt", ts)
            }.toString()
        }

        @JavascriptInterface
        fun savePriceAlerts(alertsJson: String) {
            prefs.edit().putString("price_alerts", alertsJson).apply()
        }

        @JavascriptInterface
        fun getPriceAlerts(): String {
            return prefs.getString("price_alerts", "[]") ?: "[]"
        }

        @JavascriptInterface
        fun setRemoteSelectorsUrl(url: String) {
            val clean = url.trim()
            prefs.edit().putString("remote_selectors_url", clean).apply()
            if (clean.isEmpty()) {
                prefs.edit().remove("cached_remote_selectors").apply()
            } else {
                prefetchRemoteSelectors()
            }
        }

        @JavascriptInterface
        fun getRemoteSelectorsUrl(): String {
            return prefs.getString("remote_selectors_url", "") ?: ""
        }

        @JavascriptInterface
        fun copyToClipboard(label: String, text: String): Boolean {
            return runCatching {
                val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText(label, text))
                true
            }.getOrDefault(false)
        }

        @JavascriptInterface
        fun scheduleDailyMarketDigest(hour: Int, minute: Int) {
            DailyMarketDigestWorker.scheduleDaily(this@MainActivity, hour, minute)
        }

        @JavascriptInterface
        fun runDailyDigestNow() {
            DailyMarketDigestWorker.runNow(this@MainActivity)
        }

        @JavascriptInterface
        fun hardResetWebView() {
            runOnUiThread {
                mainWebView?.clearCache(true)
                mainWebView?.clearHistory()
                createAndAttachMainWebView(EA_WEB_APP_URL)
            }
        }

        @JavascriptInterface
        fun getDailyDigest(): String {
            return prefs.getString("daily_market_digest", "") ?: ""
        }
    }

    companion object {
        const val EA_WEB_APP_URL = "https://www.ea.com/ea-sports-fc/ultimate-team/web-app/"
        private const val MOBILE_USER_AGENT =
            "Mozilla/5.0 (Linux; Android 15; Pixel 9 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
        private const val MAX_RENDER_CRASHES = 3
        private const val PRICE_CACHE_TTL_MS = 20L * 60L * 1000L
        private var activeInstance: WeakReference<MainActivity>? = null

        fun dispatchJsCommand(command: String) {
            activeInstance?.get()?.evaluateControl(command)
        }
    }
}
