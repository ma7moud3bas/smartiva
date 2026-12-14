import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:smartiva/main.dart';
import 'package:smartiva/shopping.dart';
import 'package:smartiva/store.dart';
import 'storefront_test.dart' show until, tapText, capture;

void main() {
  final binding = IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('customer actions and store switching work on device', (
    tester,
  ) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
    await storage.deleteAll();
    final store = Store(prefs);
    await tester.pumpWidget(Smartiva(store: store));
    await until(tester, find.text('BROWSE CATEGORIES'));
    if (defaultTargetPlatform == TargetPlatform.android) {
      await binding.convertFlutterSurfaceToImage();
    }

    await tapText(tester, 'Profile');
    await until(tester, find.text('Sign in to your account'));
    final fields = find.byType(TextFormField).hitTestable();
    await tester.enterText(fields.at(0), 'shopper@smartiva.demo');
    await tester.enterText(fields.at(1), 'SmartivaDemo123!');
    await tester.testTextInput.receiveAction(TextInputAction.done);
    if (find.text('SIGN IN').hitTestable().evaluate().isNotEmpty) {
      await tester.tap(find.text('SIGN IN').hitTestable().first);
    }
    await until(tester, find.text('Your profile').hitTestable());

    await tapText(tester, 'Edit profile');
    final nameField = find.byWidgetPredicate(
      (w) => w is TextField && w.decoration?.labelText == 'Name',
    );
    await tester.enterText(nameField, 'Dina Mostafa');
    await tapText(tester, 'Save');
    await until(tester, find.text('Dina Mostafa').hitTestable());
    await tapText(tester, 'Wishlist');
    await until(tester, find.text('Wishlist').hitTestable());
    await until(tester, find.byTooltip('Remove from wishlist'));
    await tester.pageBack();
    await tester.pumpAndSettle();

    await tapText(tester, 'Notifications');
    await until(tester, find.textContaining('Order delivered'));
    await capture(binding, tester, 'mobile-notifications');
    await tester.pageBack();
    await tester.pumpAndSettle();
    await tapText(tester, 'Order history');
    await until(tester, find.textContaining('Order '));
    await tester.pageBack();
    await tester.pumpAndSettle();

    await tapText(tester, 'Categories');
    await until(tester, find.byType(ProductCard));
    final quickAdd = find
        .byWidgetPredicate(
          (w) =>
              w is IconButton &&
              w.onPressed != null &&
              (w.tooltip?.startsWith('Add ') ?? false),
        )
        .hitTestable();
    await until(tester, quickAdd);
    await tester.tap(quickAdd.first);
    await tester.pump(const Duration(milliseconds: 350));
    expect(store.count, 1);
    await tapText(tester, 'Cart');
    await until(tester, find.text('Shopping cart'));
    await tester.tap(find.byTooltip('Increase quantity').hitTestable().first);
    await tester.pump(const Duration(milliseconds: 500));
    expect(store.count, 2);
    final coupon = find.byWidgetPredicate(
      (w) => w is TextField && w.decoration?.hintText == 'Coupon code',
    );
    await tester.scrollUntilVisible(
      coupon,
      160,
      scrollable: find.byType(Scrollable).hitTestable().first,
    );
    await tester.enterText(coupon, 'SMART10');
    FocusManager.instance.primaryFocus?.unfocus();
    await tester.pump(const Duration(milliseconds: 350));
    await tapText(tester, 'Apply');
    await until(tester, find.text('Discount'));
    await capture(binding, tester, 'mobile-cart');

    await tester.tap(
      find.byTooltip('Open navigation menu').hitTestable().first,
    );
    await tester.pumpAndSettle();
    await tapText(tester, 'Orbit Electronics');
    await until(tester, find.text('ORBIT ELECTRONICS'));
    expect(store.count, 0);
    expect(store.user, isNull);
    await capture(binding, tester, 'mobile-orbit');
    await tester.tap(
      find.byTooltip('Open navigation menu').hitTestable().first,
    );
    await tester.pumpAndSettle();
    await tester.tap(
      find.widgetWithText(ListTile, 'Smartiva').last.hitTestable(),
    );
    await tester.pump(const Duration(milliseconds: 350));
    await until(tester, find.text('SMARTIVA'));
    expect(store.count, 2);

    await tester.tap(
      find.byTooltip('Open navigation menu').hitTestable().first,
    );
    await tester.pumpAndSettle();
    await tapText(tester, 'Open another store');
    final slug = find.byWidgetPredicate(
      (widget) =>
          widget is TextField && widget.decoration?.labelText == 'Store slug',
    );
    await tester.enterText(slug, 'missing-demo-store');
    await tapText(tester, 'Open store');
    await until(tester, find.text('Back to the default store'));
    await tapText(tester, 'Back to the default store');
    await until(tester, find.text('SMARTIVA'));
    expect(store.count, 2);
  });
}
