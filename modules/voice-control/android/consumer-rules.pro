# The recognizer finds its Java classes from native code, by name, through JNA. Neither brings rules of its own.
-keep class com.sun.jna.** { *; }
-keep class org.vosk.** { *; }
# JNA mentions desktop windows, which Android has none of.
-dontwarn java.awt.**
