package com.o7games.o7fc

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class O7FCActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            NotificationHelper.ACTION_TOGGLE_PAUSE -> {
                MainActivity.dispatchJsCommand("togglePause")
            }
            NotificationHelper.ACTION_STOP_RUNNER -> {
                MainActivity.dispatchJsCommand("stopAll")
                val stopSvc = Intent(context, O7FCForegroundService::class.java)
                    .setAction(O7FCForegroundService.ACTION_STOP)
                context.startService(stopSvc)
            }
        }
    }
}
