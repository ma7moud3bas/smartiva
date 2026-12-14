import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:smartiva/main.dart';
import 'package:smartiva/store.dart';
import 'storefront_test.dart' show until, tapText;

Future<void> exposedFrame(WidgetTester tester, String label) async {
  await tester.pumpAndSettle();
  // ignore: avoid_print
  print('SMARTIVA_SCREEN_READY $label');
  await Future<void>.delayed(const Duration(seconds: 4));
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('two stores apply their own copy and palette on device', (
    tester,
  ) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
    await storage.deleteAll();
    final store = Store(prefs);
    await tester.pumpWidget(Smartiva(store: store));
    await until(tester, find.text('Upgrade your everyday.'));
    expect(store.color, const Color(0xff0b5ed7));
    expect(store.page, const Color(0xfff4f7fe));
    expect(store.logo, endsWith('/branding/smartiva.png'));
    await exposedFrame(tester, 'mobile-smartiva');

    await tester.tap(
      find.byTooltip('Open navigation menu').hitTestable().first,
    );
    await tester.pumpAndSettle();
    await tapText(tester, 'Orbit Electronics');
    await until(tester, find.text('Find your frequency.'));
    expect(store.color, const Color(0xff5b3bb8));
    expect(store.page, const Color(0xfff7f4ff));
    expect(store.logo, endsWith('/branding/orbit.png'));
    expect(store.searchPlaceholder, 'Search audio, cameras and more');
    await exposedFrame(tester, 'mobile-orbit');
  });
}
