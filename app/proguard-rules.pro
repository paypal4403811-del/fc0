# Preserve O7FC WebView JavascriptInterface methods
-keepclassmembers class com.o7games.o7fc.MainActivity$O7FCBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes *Annotation*
