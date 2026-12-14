import 'package:flutter_test/flutter_test.dart';
import 'package:smartiva/store.dart';

void main() {
  test('displays minor-unit currency consistently', () {
    expect(money(26900), r'$269.00');
    expect(money(125), r'$1.25');
    expect(
      rows([
        {'id': 'example'},
      ]).single['id'],
      'example',
    );
    expect(randomKey(), matches(RegExp(r'^[A-Za-z0-9_-]{43}$')));
  });
}
