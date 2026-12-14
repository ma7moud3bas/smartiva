import 'dart:async';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'account.dart';
import 'shopping.dart';
import 'store.dart';

class SummaryPanel extends StatelessWidget {
  const SummaryPanel({super.key, required this.summary, this.coupon});
  final Json summary;
  final Widget? coupon;
  @override
  Widget build(BuildContext context) {
    Widget line(String label, String value, {bool total = false}) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontWeight: total ? FontWeight.w800 : FontWeight.normal,
              fontSize: total ? 18 : 15,
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontWeight: total ? FontWeight.w800 : FontWeight.w600,
              fontSize: total ? 19 : 15,
              color: total ? Theme.of(context).colorScheme.primary : null,
            ),
          ),
        ],
      ),
    );
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        border: Border.all(color: Theme.of(context).colorScheme.outline),
        borderRadius: BorderRadius.circular(9),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text(
            'Order summary',
            style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900),
          ),
          const SizedBox(height: 10),
          line('Subtotal', money(summary['subtotalMinor'])),
          if ((summary['discountMinor'] as int? ?? 0) > 0)
            line('Discount', '-${money(summary['discountMinor'])}'),
          line(
            'Shipping estimate',
            summary.containsKey('shippingMinor')
                ? money(summary['shippingMinor'])
                : '—',
          ),
          line(
            'Tax estimate',
            summary.containsKey('taxMinor') ? money(summary['taxMinor']) : '—',
          ),
          const Divider(),
          line(
            'Order total',
            summary.containsKey('totalMinor')
                ? money(summary['totalMinor'])
                : '—',
            total: true,
          ),
          if (coupon != null) ...[const SizedBox(height: 11), coupon!],
        ],
      ),
    );
  }
}

class CartPage extends StatefulWidget {
  const CartPage({super.key, required this.store});
  final Store store;
  @override
  State<CartPage> createState() => _CartPageState();
}

class _CartPageState extends State<CartPage> {
  final couponInput = TextEditingController();
  String coupon = '', fingerprint = '';
  Json? quote;
  String? error;
  bool loading = false;
  int version = 0;
  Store get store => widget.store;

  @override
  void initState() {
    super.initState();
    store.addListener(cartChanged);
    final items = store.orderItems;
    fingerprint = items.toString();
    if (items.isNotEmpty) unawaited(load());
  }

  void cartChanged() {
    final next = store.orderItems.toString();
    if (fingerprint != next) {
      fingerprint = next;
      unawaited(load());
    }
  }

  Future<void> load({String? candidate}) async {
    final items = store.orderItems;
    final current = ++version;
    setState(() {
      error = null;
      loading = items.isNotEmpty;
      quote = null;
    });
    if (items.isEmpty) return;
    try {
      final result = await store.request(
        '/checkout/quote',
        method: 'POST',
        body: {'items': items, 'coupon': candidate ?? coupon},
      );
      if (mounted && current == version) {
        setState(() {
          quote = result;
          coupon = candidate ?? coupon;
        });
      }
    } catch (e) {
      if (mounted && current == version) setState(() => error = e.toString());
    } finally {
      if (mounted && current == version) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: store,
    builder: (context, _) {
      final pending = store.pending;
      final cart = store.cart.values.toList();
      if (cart.isEmpty && pending == null) {
        return const EmptyState(
          'Your cart is empty. Browse products to get started.',
          Icons.shopping_bag_outlined,
        );
      }
      return Column(
        children: [
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(15, 13, 15, 12),
              children: [
                const Text(
                  'Shopping cart',
                  style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900),
                ),
                const SizedBox(height: 5),
                const Text('Review your selection of premium electronics.'),
                const SizedBox(height: 20),
                if (pending != null)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.receipt_long),
                      title: Text(
                        pending['status'] == 'PAID'
                            ? 'View last payment'
                            : 'Check a pending payment',
                      ),
                      trailing: const Icon(Icons.arrow_forward_ios, size: 16),
                      onTap: () => open(context, PaymentPage(store: store)),
                    ),
                  ),
                for (final product in cart)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: Theme.of(context).colorScheme.surface,
                        borderRadius: BorderRadius.circular(9),
                        border: Border.all(
                          color: Theme.of(context).colorScheme.outline,
                        ),
                      ),
                      child: Row(
                        children: [
                          SizedBox.square(
                            dimension: 66,
                            child: ProductImage(
                              url: product['imageUrl'] as String?,
                              store: store,
                            ),
                          ),
                          const SizedBox(width: 9),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        product['title'] as String,
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                    ),
                                    IconButton(
                                      tooltip: 'Remove ${product['title']}',
                                      visualDensity: VisualDensity.compact,
                                      onPressed: () =>
                                          store.remove(product['id'] as String),
                                      icon: const Icon(Icons.close, size: 18),
                                    ),
                                  ],
                                ),
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Flexible(
                                      child: Text(
                                        money(product['priceMinor']),
                                        style: TextStyle(
                                          fontWeight: FontWeight.w900,
                                          color: store.color,
                                          fontSize: 17,
                                        ),
                                      ),
                                    ),
                                    StepperControl(
                                      value: product['quantity'] as int,
                                      decrease: () => store.change(
                                        product['id'] as String,
                                        -1,
                                      ),
                                      increase: () => store.change(
                                        product['id'] as String,
                                        1,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                if (cart.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  SummaryPanel(
                    summary: quote ?? {'subtotalMinor': store.subtotal},
                    coupon: Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: couponInput,
                            textCapitalization: TextCapitalization.characters,
                            decoration: const InputDecoration(
                              hintText: 'Coupon code',
                            ),
                          ),
                        ),
                        const SizedBox(width: 7),
                        OutlinedButton(
                          onPressed: loading
                              ? null
                              : () => load(candidate: couponInput.text.trim()),
                          child: const Text('Apply'),
                        ),
                      ],
                    ),
                  ),
                  if (error != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(
                        error!,
                        style: const TextStyle(color: Colors.red),
                      ),
                    ),
                ],
              ],
            ),
          ),
          if (cart.isNotEmpty)
            Padding(
              padding: const EdgeInsets.fromLTRB(15, 7, 15, 10),
              child: SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: quote == null
                      ? null
                      : () => open(
                          context,
                          CheckoutPage(
                            store: store,
                            items: store.orderItems,
                            coupon: coupon,
                          ),
                        ),
                  icon: const Icon(Icons.arrow_forward),
                  label: Text(loading ? 'CHECKING TOTAL…' : 'CHECKOUT'),
                ),
              ),
            ),
        ],
      );
    },
  );

  @override
  void dispose() {
    store.removeListener(cartChanged);
    couponInput.dispose();
    super.dispose();
  }
}

class CheckoutPage extends StatefulWidget {
  const CheckoutPage({
    super.key,
    required this.store,
    required this.items,
    this.coupon = '',
    this.removeFromCart = true,
  });
  final Store store;
  final List<Json> items;
  final String coupon;
  final bool removeFromCart;
  @override
  State<CheckoutPage> createState() => _CheckoutPageState();
}

class _CheckoutPageState extends State<CheckoutPage> {
  final form = GlobalKey<FormState>();
  final key = randomKey();
  final attempt = randomKey();
  final fields = <String, TextEditingController>{
    for (final field in [
      'name',
      'lastname',
      'email',
      'phone',
      'address',
      'apartment',
      'city',
      'country',
      'postalCode',
    ])
      field: TextEditingController(),
  };
  Json? quote;
  String? error;
  bool busy = false;
  Store get store => widget.store;

  @override
  void initState() {
    super.initState();
    fillUser();
    unawaited(loadQuote());
  }

  void fillUser() {
    final user = store.user;
    if (user == null) return;
    final name = (user['name'] as String? ?? '').split(' ');
    fields['name']!.text = name.first;
    fields['lastname']!.text = name.skip(1).join(' ');
    fields['email']!.text = user['email'] as String;
    fields['phone']!.text = user['phone'] as String? ?? '';
  }

  Future<void> loadQuote() async {
    try {
      final data = await store.request(
        '/checkout/quote',
        method: 'POST',
        body: {'items': widget.items, 'coupon': widget.coupon},
      );
      if (mounted) setState(() => quote = data);
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    }
  }

  Future<void> pay() async {
    if (!form.currentState!.validate() || quote == null) return;
    final pending = store.pending;
    if (pending != null && !['PAID', 'EXPIRED'].contains(pending['status'])) {
      await open(context, PaymentPage(store: store));
      return;
    }

    setState(() {
      busy = true;
      error = null;
    });
    try {
      final payment = await store.request(
        '/checkout/sessions',
        method: 'POST',
        checkoutKey: key,
        body: {
          'idempotencyKey': attempt,
          'mobile': true,
          'items': widget.items,
          'coupon': widget.coupon,
          'totalMinor': quote!['totalMinor'],
          'shipping': fields.map(
            (field, controller) => MapEntry(field, controller.text.trim()),
          ),
        },
      );
      await store.rememberCheckout({
        ...payment,
        'key': key,
        'items': widget.items,
        'removeFromCart': widget.removeFromCart,
      });
      if (!mounted) return;
      await Navigator.pushReplacement(
        context,
        MaterialPageRoute(
          builder: (_) => PaymentPage(store: store, launch: true),
        ),
      );
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
      if (e is ApiError && e.status == 409) unawaited(loadQuote());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Widget field(String code, String label, {TextInputType? keyboard}) => Padding(
    padding: const EdgeInsets.only(bottom: 11),
    child: TextFormField(
      controller: fields[code],
      keyboardType: keyboard,
      readOnly: code == 'email' && store.user != null,
      decoration: InputDecoration(labelText: label),
      validator: code == 'apartment'
          ? null
          : (value) {
              if ((value?.trim() ?? '').isEmpty) return 'Required';
              if (code == 'email' && !value!.contains('@')) {
                return 'Enter a valid email';
              }
              return null;
            },
    ),
  );

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Checkout')),
    body: Form(
      key: form,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Text(
            'Contact and shipping',
            style: TextStyle(fontWeight: FontWeight.w900, fontSize: 23),
          ),
          if (store.user == null)
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton(
                onPressed: () async {
                  await open(context, SignInPage(store: store));
                  if (mounted) setState(fillUser);
                },
                child: const Text('Sign in to save this order to your account'),
              ),
            ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(child: field('name', 'First name')),
              const SizedBox(width: 8),
              Expanded(child: field('lastname', 'Last name')),
            ],
          ),
          field('email', 'Email address', keyboard: TextInputType.emailAddress),
          field('phone', 'Phone', keyboard: TextInputType.phone),
          field('address', 'Street address'),
          field('apartment', 'Apartment (optional)'),
          field('city', 'City'),
          field('country', 'Country'),
          field('postalCode', 'Postal code'),
          if (quote != null) SummaryPanel(summary: quote!),
          if (error != null)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Text(error!, style: const TextStyle(color: Colors.red)),
            ),
          if (quote == null && error != null)
            TextButton(
              onPressed: loadQuote,
              child: const Text('Refresh total'),
            ),
          const SizedBox(height: 14),
          FilledButton.icon(
            onPressed: busy || quote == null ? null : pay,
            icon: const Icon(Icons.lock_outline),
            label: Text(busy ? 'Opening Stripe…' : 'Pay by card with Stripe'),
          ),
          const SizedBox(height: 20),
        ],
      ),
    ),
  );

  @override
  void dispose() {
    for (final field in fields.values) {
      field.dispose();
    }
    super.dispose();
  }
}

class PaymentPage extends StatefulWidget {
  const PaymentPage({super.key, required this.store, this.launch = false});
  final Store store;
  final bool launch;
  @override
  State<PaymentPage> createState() => _PaymentPageState();
}

class _PaymentPageState extends State<PaymentPage> with WidgetsBindingObserver {
  bool busy = false;
  String? error;
  Store get store => widget.store;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      if (widget.launch) {
        await launchPayment();
      } else if (mounted) {
        await update();
      }
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && mounted) unawaited(update());
  }

  Future<void> launchPayment() async {
    final url = store.pending?['checkoutUrl'] as String?;
    if (url == null) {
      await update();
      return;
    }
    final uri = Uri.parse(url);
    if (uri.scheme != 'https' || uri.host != 'checkout.stripe.com') {
      if (mounted) setState(() => error = 'Invalid payment page.');
      return;
    }
    try {
      if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
        throw StateError('Could not open the payment page.');
      }
    } catch (_) {
      if (mounted) setState(() => error = 'Could not open the payment page.');
    }
  }

  Future<void> update({bool cancel = false}) async {
    final pending = store.pending;
    if (busy ||
        pending == null ||
        ['PAID', 'EXPIRED'].contains(pending['status'])) {
      return;
    }
    setState(() {
      busy = true;
      error = null;
    });
    try {
      final data = await store.request(
        '/checkout/sessions/${pending['id']}${cancel ? '/cancel' : ''}',
        method: cancel ? 'POST' : 'GET',
        checkoutKey: pending['key'] as String,
      );
      if (data['status'] == 'PAID' && pending['removeFromCart'] == true) {
        store.removePurchased(rows(pending['items']));
      }
      await store.rememberCheckout({...pending, ...data});
      if (data['status'] == 'PAID') unawaited(store.refreshAccount());
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final pending = store.pending;
    final status = pending?['status'];
    final paid = status == 'PAID';
    final expired = status == 'EXPIRED';
    final id = pending?['orderId'] as String?;
    return Scaffold(
      appBar: AppBar(title: const Text('Payment status')),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(23),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                paid
                    ? Icons.check_circle_outline
                    : expired
                    ? Icons.cancel_outlined
                    : Icons.credit_card,
                size: 60,
                color: store.color,
              ),
              const SizedBox(height: 13),
              Text(
                paid
                    ? 'Payment confirmed'
                    : expired
                    ? 'Checkout canceled'
                    : 'Complete your payment',
                style: const TextStyle(
                  fontWeight: FontWeight.w900,
                  fontSize: 25,
                ),
                textAlign: TextAlign.center,
              ),
              if (paid && id != null)
                Text(
                  'Order ${orderRef(id)} · ${money(pending?['totalMinor'])}',
                ),
              if (!paid && !expired)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 10),
                  child: Text(
                    'Pay in the Stripe browser page, then return here to check your order.',
                    textAlign: TextAlign.center,
                  ),
                ),
              if (error != null)
                Text(error!, style: const TextStyle(color: Colors.red)),
              const SizedBox(height: 10),
              if (paid && store.user != null && id != null)
                FilledButton(
                  onPressed: () =>
                      open(context, OrderPage(store: store, id: id)),
                  child: const Text('View order'),
                ),
              if (!paid && !expired) ...[
                if (pending?['checkoutUrl'] != null)
                  FilledButton(
                    onPressed: launchPayment,
                    child: const Text('Open Stripe Checkout'),
                  ),
                OutlinedButton(
                  onPressed: busy ? null : () => update(),
                  child: Text(busy ? 'Checking…' : 'Check payment status'),
                ),
                TextButton(
                  onPressed: busy ? null : () => update(cancel: true),
                  child: const Text('Cancel checkout'),
                ),
              ],
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: Text(paid ? 'Back to store' : 'Back to cart'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }
}
