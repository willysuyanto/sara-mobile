// react-native-audio-record predates AGP 8: its library module has no namespace
// and pins an old build-tools version. Patch both after install.
import { readFile, writeFile } from 'node:fs/promises';

const file = new URL(
  '../node_modules/react-native-audio-record/android/build.gradle',
  import.meta.url,
);
const namespace = "    namespace 'com.goodatlas.audiorecord'";

try {
  let source = await readFile(file, 'utf8');
  const before = source;
  source = source.replace(/^\s*buildToolsVersion.*\n/m, '');
  if (!source.includes('namespace ')) {
    source = source.replace('android {', `android {\n${namespace}`);
  }
  if (source !== before) await writeFile(file, source);
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
