import 'dart:async';
import 'dart:convert';
import 'dart:math';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

typedef Json = Map<String, dynamic>;
const storage = FlutterSecureStorage();
String get apiRoot {
  const configured = String.fromEnvironment('API_URL');
  if (configured.isNotEmpty) return configured.replaceAll(RegExp(r'/+$'), '');
  return !kIsWeb && defaultTargetPlatform == TargetPlatform.android
      ? 'http://10.0.2.2:3100'
      : 'http://127.0.0.1:3100';
}

String randomKey() {
  final random = Random.secure();
  return base64Url
      .encode(List<int>.generate(32, (_) => random.nextInt(256)))
      .replaceAll('=', '');
}

String money(Object? minor) =>
    '\$${((minor as num? ?? 0) / 100).toStringAsFixed(2)}';
List<Json> rows(Object? items) => (items as List? ?? []).cast<Json>();

class ApiError implements Exception {
  const ApiError(this.status, this.message);
  final int status;
  final String message;
  @override
  String toString() => message;
}

class Store extends ChangeNotifier {
  Store(this.prefs);
  final SharedPreferences prefs;
  final client = http.Client();
  static const defaultTenant = String.fromEnvironment(
    'STORE_SLUG',
    defaultValue: 'smartiva',
  );
  static const tenantLocked = bool.fromEnvironment('STORE_LOCK');
  String tenant = defaultTenant;
  Json config = {};
  Json? user;
  String? _access;
  String? _refresh;
  bool _remember = false;
  Future<void>? _refreshing;
  bool loading = true;
  String? error;
  final Map<String, Json> cart = {};
  final Set<String> savedIds = {};
  List<String> recent = [];
  int unread = 0;
  int _switchVersion = 0;
  final ValueNotifier<int> recommendationsVersion = ValueNotifier(0);

  Json get brand => config['brand'] as Json? ?? {};
  Json get palette => brand['theme'] as Json? ?? {};
  String get name => config['name'] as String? ?? 'Store';
  String get heroTitle =>
      brand['heroTitle'] as String? ?? 'Find your next favorite.';
  String get heroDescription => brand['heroDescription'] as String? ?? '';
  String get tagline => brand['tagline'] as String? ?? '';
  String get searchPlaceholder =>
      brand['searchPlaceholder'] as String? ?? 'Search products';
  String get supportEmail => brand['supportEmail'] as String? ?? '';
  String? get logo => media(brand['logo']);
  String? get heroImage => media(brand['heroImage']);
  double get radius => (palette['radius'] as num?)?.toDouble() ?? 15;

  Color get color => token('primary', 0xff0b5ed7);
  Color get accent => token('accent', 0xff176dde);
  Color get inkPrimary => token('textPrimary', 0xff0b5ed7);
  Color get heroEnd => token('heroEnd', 0xff176dde);
  Color get onPrimary => token('onPrimary', 0xffffffff);
  Color get page => token('page', 0xfff4f7fe);
  Color get panel => token('surface', 0xffffffff);
  Color get soft => token('soft', 0xffeaf1ff);
  Color get ink => token('ink', 0xff101b30);
  Color get muted => token('muted', 0xff4b5b75);
  Color get border => token('border', 0xffd9e3f4);

  Color token(String name, int fallback) {
    final raw = palette[name];
    if (raw is! String || !RegExp(r'^#[0-9a-fA-F]{6}$').hasMatch(raw)) {
      return Color(fallback);
    }
    return Color(0xff000000 | int.parse(raw.substring(1), radix: 16));
  }

  String? media(Object? value) {
    if (value is! String || value.isEmpty) return null;
    final uri = Uri.tryParse(value);
    if (uri == null) return null;
    if (value.startsWith('/') && !value.startsWith('//')) {
      return '$apiRoot${uri.toString()}';
    }
    return uri.scheme == 'https' && uri.host.isNotEmpty ? uri.toString() : null;
  }

  int get count =>
      cart.values.fold<int>(0, (sum, item) => sum + (item['quantity'] as int));
  int get subtotal => cart.values.fold<int>(
    0,
    (sum, item) =>
        sum + (item['quantity'] as int) * (item['priceMinor'] as int),
  );
  List<Json> get orderItems => cart.values
      .map(
        (product) => {
          'productId': product['id'],
          'quantity': product['quantity'],
        },
      )
      .toList();

  Future<void> initialize() => selectTenant(
    tenantLocked ? defaultTenant : (prefs.getString('store') ?? defaultTenant),
  );
  String _stored(String kind) => '${kind}_$tenant';

  Future<void> selectTenant(String slug) async {
    if (tenantLocked && slug != defaultTenant) return;
    final generation = ++_switchVersion;
    tenant = slug;
    loading = true;
    config = {};
    error = null;
    user = null;
    _access = null;
    _refresh = null;
    _refreshing = null;
    _remember = false;
    unread = 0;
    savedIds.clear();
    cart.clear();
    recent = prefs.getStringList(_stored('recent')) ?? [];
    final persisted = prefs.getString(_stored('cart'));
    if (persisted != null) {
      try {
        for (final product in rows(jsonDecode(persisted))) {
          cart[product['id'] as String] = product;
        }
      } catch (_) {
        cart.clear();
      }
    }
    notifyListeners();
    try {
      await prefs.setString('store', slug);
      final store = await request('/config', anonymous: true);
      if (generation != _switchVersion) return;
      config = store;
      final stored = await storage.read(key: _stored('refresh'));
      if (generation != _switchVersion) return;
      _refresh = stored;
      _remember = stored != null;
      if (stored != null) {
        try {
          await _renew();
          await refreshAccount();
        } on ApiError catch (e) {
          if (e.status == 401 || e.status == 403) await _clearSession();
        }
      }
    } catch (e) {
      if (generation == _switchVersion) error = e.toString();
    } finally {
      if (generation == _switchVersion) {
        loading = false;
        notifyListeners();
      }
    }
  }

  Future<Json> request(
    String path, {
    String method = 'GET',
    Json? body,
    Map<String, String>? query,
    bool anonymous = false,
    String? checkoutKey,
  }) async {
    final store = tenant;
    final currentToken = _access;
    Future<Json> send(String? token) async {
      final uri = Uri.parse(
        '$apiRoot/api/storefront/v1$path',
      ).replace(queryParameters: query);
      final request = http.Request(method, uri);
      request.headers['X-Tenant-ID'] = store;
      if (checkoutKey != null) request.headers['X-Checkout-Key'] = checkoutKey;
      if (!anonymous && token != null) {
        request.headers['Authorization'] = 'Bearer $token';
      }
      if (body != null) {
        request.headers['Content-Type'] = 'application/json';
        request.body = jsonEncode(body);
      }
      http.Response result;
      try {
        result = await http.Response.fromStream(
          await client.send(request),
        ).timeout(const Duration(seconds: 22));
      } catch (_) {
        throw const ApiError(
          0,
          'Could not reach the store. Check your connection and try again.',
        );
      }
      Json payload;
      try {
        payload = result.body.isEmpty ? {} : (jsonDecode(result.body) as Json);
      } catch (_) {
        payload = {};
      }
      if (result.statusCode < 200 || result.statusCode >= 300) {
        throw ApiError(
          result.statusCode,
          payload['error']?.toString() ?? 'Something went wrong. Try again.',
        );
      }
      if (tenant != store) {
        throw const ApiError(409, 'The current store changed.');
      }
      return payload;
    }

    try {
      return await send(currentToken);
    } on ApiError catch (e) {
      if (e.status != 401 || anonymous || _refresh == null || store != tenant) {
        rethrow;
      }
      if (currentToken == _access) await _renew();
      return send(_access);
    }
  }

  Future<void> _renew() async {
    if (_refreshing != null) return _refreshing;
    final pending = _performRenew();
    _refreshing = pending;
    try {
      await pending;
    } finally {
      if (identical(_refreshing, pending)) _refreshing = null;
    }
  }

  Future<void> _performRenew() async {
    final store = tenant;
    try {
      final data = await request(
        '/auth/refresh',
        method: 'POST',
        body: {'refreshToken': _refresh},
        anonymous: true,
      );
      await _applySession(data);
    } on ApiError catch (e) {
      if (store == tenant && (e.status == 401 || e.status == 403)) {
        await _clearSession();
      }
      rethrow;
    }
  }

  Future<void> _applySession(Json data) async {
    _access = data['accessToken'] as String;
    _refresh = data['refreshToken'] as String;
    user = data['user'] as Json;
    if (_remember) {
      await storage.write(key: _stored('refresh'), value: _refresh);
    }
    notifyListeners();
  }

  Future<void> signIn(String email, String password, bool remember) async {
    final data = await request(
      '/auth/login',
      method: 'POST',
      body: {'email': email, 'password': password},
      anonymous: true,
    );
    _remember = remember;
    if (!remember) await storage.delete(key: _stored('refresh'));
    await _applySession(data);
    await refreshAccount();
  }

  Future<void> register(
    String name,
    String email,
    String password,
    bool remember,
  ) async {
    await request(
      '/auth/register',
      method: 'POST',
      body: {'name': name, 'email': email, 'password': password},
      anonymous: true,
    );
    await signIn(email, password, remember);
  }

  Future<void> signOut() async {
    try {
      await request(
        '/auth/logout',
        method: 'POST',
        body: {'refreshToken': _refresh},
        anonymous: true,
      );
    } finally {
      await _clearSession();
    }
  }

  Future<void> _clearSession() async {
    final key = _stored('refresh');
    _access = null;
    _refresh = null;
    _remember = false;
    user = null;
    unread = 0;
    savedIds.clear();
    await storage.delete(key: key);
    notifyListeners();
  }

  Future<void> refreshAccount() async {
    if (user == null) return;
    try {
      final results = await Future.wait([
        request('/me/wishlist'),
        request('/me/notifications', query: {'limit': '1'}),
      ]);
      savedIds
        ..clear()
        ..addAll(rows(results[0]['items']).map((p) => p['id'] as String));
      unread = results[1]['unreadCount'] as int? ?? 0;
      notifyListeners();
    } on ApiError {
      // A temporary inbox or wishlist failure does not invalidate a successful sign-in.
    }
  }

  Future<void> editProfile(String name, String phone) async {
    user = await request(
      '/me',
      method: 'PATCH',
      body: {'name': name, 'phone': phone},
    );
    notifyListeners();
  }

  Future<void> toggleSaved(String id) async {
    final saved = savedIds.contains(id);
    await request('/me/wishlist/$id', method: saved ? 'DELETE' : 'PUT');
    if (saved) {
      savedIds.remove(id);
    } else {
      savedIds.add(id);
    }
    notifyListeners();
  }

  void viewProduct(String id) {
    // Details can be rebuilt; revisiting the same most-recent item changes nothing.
    if (recent.firstOrNull == id) return;
    recent = [id, ...recent.where((item) => item != id)].take(5).toList();
    unawaited(prefs.setStringList(_stored('recent'), recent));
    recommendationsVersion.value++;
  }

  void add(Json product, {int quantity = 1}) {
    if (product['available'] != true) {
      throw const ApiError(409, 'This product is out of stock.');
    }
    final id = product['id'] as String;
    final amount = (cart[id]?['quantity'] as int? ?? 0) + quantity;
    final max = min(20, product['stockQuantity'] as int? ?? 20);
    if (amount > max) {
      throw ApiError(409, 'Only $max available for this order.');
    }
    cart[id] = {...product, 'quantity': amount};
    _saveCart();
  }

  void change(String id, int delta) {
    final item = cart[id];
    if (item == null) return;
    final value = (item['quantity'] as int) + delta;
    if (value < 1) {
      cart.remove(id);
    } else if (value <= min(20, item['stockQuantity'] as int? ?? 20)) {
      cart[id] = {...item, 'quantity': value};
    }
    _saveCart();
  }

  void remove(String id) {
    cart.remove(id);
    _saveCart();
  }

  void removePurchased(List<Json> items) {
    for (final item in items) {
      change(item['productId'] as String, -(item['quantity'] as int));
    }
  }

  void _saveCart() {
    unawaited(
      prefs.setString(_stored('cart'), jsonEncode(cart.values.toList())),
    );
    notifyListeners();
  }

  Json? get pending {
    final saved = prefs.getString(_stored('checkout'));
    return saved == null ? null : jsonDecode(saved) as Json;
  }

  Future<void> rememberCheckout(Json? data) async {
    if (data == null) {
      await prefs.remove(_stored('checkout'));
    } else {
      await prefs.setString(_stored('checkout'), jsonEncode(data));
    }
    notifyListeners();
  }

  @override
  void dispose() {
    client.close();
    recommendationsVersion.dispose();
    super.dispose();
  }
}
