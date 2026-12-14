import 'dart:io';
import 'package:integration_test/integration_test_driver_extended.dart';

Future<void> main() => integrationDriver(
  onScreenshot: (name, bytes, [args]) async {
    final path =
        Platform.environment['SMARTIVA_SCREENSHOTS'] ?? 'build/screenshots';
    final dir = Directory(path)..createSync(recursive: true);
    await File('${dir.path}/$name.png').writeAsBytes(bytes);
    return true;
  },
);
