package io.cookpal.voicecontrol

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.net.URI
import java.util.zip.ZipException
import java.util.zip.ZipInputStream
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class VoiceControlModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("VoiceControl")

    AsyncFunction("unzip") Coroutine { archive: URI, directory: URI ->
      withContext(Dispatchers.IO) { extract(File(archive), File(directory).canonicalFile) }
    }
  }

  private fun extract(archive: File, directory: File) {
    ZipInputStream(archive.inputStream().buffered()).use { zip ->
      generateSequence { zip.nextEntry }.forEach { entry ->
        val target = File(directory, entry.name).canonicalFile
        if (!target.startsWith(directory)) {
          throw ZipException("Entry outside of the directory: ${entry.name}")
        }
        if (entry.isDirectory) {
          target.mkdirs()
        } else {
          target.parentFile?.mkdirs()
          target.outputStream().use { zip.copyTo(it) }
        }
      }
    }
  }
}
