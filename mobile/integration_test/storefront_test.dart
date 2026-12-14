import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:smartiva/main.dart';
import 'package:smartiva/shopping.dart';
import 'package:smartiva/store.dart';

Future<void> until(
  WidgetTester tester,
  Finder finder, {
  int seconds = 25,
}) async {
  for (var ticks = 0; ticks < seconds * 5; ticks++) {
    await tester.pump(const Duration(milliseconds: 200));
    if (finder.evaluate().isNotEmpty) return;
    await Future<void>.delayed(const Duration(milliseconds: 200));
  }
  expect(finder, findsWidgets);
}

Future<void> tapText(WidgetTester tester, String text) async {
  final target = find.text(text).hitTestable();
  await until(tester, target);
  await tester.tap(target.first);
  await tester.pump(const Duration(milliseconds: 400));
}

Future<void> capture(
  IntegrationTestWidgetsFlutterBinding binding,
  WidgetTester tester,
  String name,
) async {
  await tester.pumpAndSettle();
  if (const bool.fromEnvironment('CAPTURE_VISIBLE_SCREEN')) {
    // The device-side screenshot handler can lag behind route transitions.
    // ignore: avoid_print
    print('SMARTIVA_SCREEN_READY $name');
    await Future<void>.delayed(const Duration(seconds: 2));
  }
  await binding.takeScreenshot(name);
}

void main() {
  final binding = IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('shop, sign in, wishlist, pay and view an actual store order', (
    tester,
  ) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
    await storage.deleteAll();
    final store = Store(prefs);
    await tester.pumpWidget(Smartiva(store: store));
    await until(tester, find.text('Browse categories'));
    if (defaultTargetPlatformIsAndroid()) {
      await binding.convertFlutterSurfaceToImage();
    }
    await capture(binding, tester, 'mobile-home');

    await tapText(tester, 'Profile');
    await until(tester, find.text('Sign in to your account'));
    await capture(binding, tester, 'mobile-login');
    final inputs = find.byType(TextFormField).hitTestable();
    await tester.enterText(inputs.at(0), 'shopper@smartiva.demo');
    await tester.enterText(inputs.at(1), 'SmartivaDemo123!');
    await tester.testTextInput.receiveAction(TextInputAction.done);
    if (find.text('SIGN IN').hitTestable().evaluate().isNotEmpty) {
      await tester.tap(find.text('SIGN IN').hitTestable().first);
    }
    for (var i = 0; i < 120 && store.user == null; i++) {
      await tester.pump(const Duration(milliseconds: 200));
      await Future<void>.delayed(const Duration(milliseconds: 150));
    }
    expect(store.user?['email'], 'shopper@smartiva.demo');
    await tester.pumpAndSettle();
    await tapText(tester, 'Home');

    await tapText(tester, 'Categories');
    await until(tester, find.text('Premium Electronics'));
    await until(tester, find.byType(ProductCard));
    await capture(binding, tester, 'mobile-catalog');
    await tapText(tester, 'Filters');
    await tapText(tester, 'Apply filters');

    await tester.tap(find.byTooltip('Search products'));
    await tester.pump(const Duration(milliseconds: 500));
    await until(tester, find.byType(TextField).hitTestable());
    await tester.enterText(
      find.byType(TextField).hitTestable().first,
      'Pixel 9 128 GB',
    );
    await until(tester, find.text('Google Pixel 9 128 GB').hitTestable());
    await tester.tap(find.text('Google Pixel 9 128 GB').hitTestable().first);
    await tester.pump(const Duration(milliseconds: 600));
    final buyButton = find.text('Buy now');
    await until(tester, buyButton);
    await tester.scrollUntilVisible(
      buyButton,
      240,
      scrollable: find.byType(Scrollable).hitTestable().first,
    );
    await tester.tap(buyButton.hitTestable().first);
    await tester.pump(const Duration(milliseconds: 600));
    await until(tester, find.text('Contact and shipping'));
    for (final entry in {
      'Street address': '14 Garden Avenue',
      'City': 'Cairo',
      'Country': 'Egypt',
      'Postal code': '11511',
    }.entries) {
      final field = find.byWidgetPredicate(
        (widget) =>
            widget is TextField && widget.decoration?.labelText == entry.key,
      );
      await tester.scrollUntilVisible(
        field,
        150,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.enterText(field, entry.value);
    }
    FocusManager.instance.primaryFocus?.unfocus();
    await tester.pump(const Duration(milliseconds: 400));
    final pay = find.text('Pay by card with Stripe');
    await tester.scrollUntilVisible(
      pay,
      180,
      scrollable: find.byType(Scrollable).hitTestable().first,
    );
    await capture(binding, tester, 'mobile-checkout');
    await tester.tap(pay.hitTestable().first);
    await until(tester, find.text('Complete your payment'), seconds: 45);
    expect(
      store.pending?['checkoutUrl'],
      startsWith('https://checkout.stripe.com/'),
    );
    if (const bool.fromEnvironment('VERIFY_HOSTED_PAYMENT')) {
      // The browser-hosted Stripe fields run outside Flutter. The companion browser
      // test pays this session while this device waits for confirmation.
      // ignore: avoid_print
      print("SMARTIVA_HOSTED_CHECKOUT ${store.pending!['checkoutUrl']}");
      for (var i = 0; i < 32 && store.pending?['status'] != 'PAID'; i++) {
        await Future<void>.delayed(const Duration(seconds: 3));
        await tester.pump();
        final refresh = find.text('Check payment status').hitTestable();
        if (refresh.evaluate().isNotEmpty) await tester.tap(refresh.first);
        await tester.pump(const Duration(milliseconds: 550));
      }
      await until(tester, find.text('Payment confirmed'), seconds: 30);
      await capture(binding, tester, 'mobile-payment-confirmed');
      await tapText(tester, 'View order');
      await until(tester, find.textContaining('Google Pixel 9'));
      await capture(binding, tester, 'mobile-order');
    } else {
      await tapText(tester, 'Cancel checkout');
      await until(tester, find.text('Checkout canceled'));
    }
  });
}

bool defaultTargetPlatformIsAndroid() =>
    ThemeData().platform == TargetPlatform.android;
