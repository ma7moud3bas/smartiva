import 'dart:async';
import 'package:flutter/material.dart';
import 'shopping.dart';
import 'store.dart';

class SignInPage extends StatefulWidget {
  const SignInPage({super.key, required this.store, this.embedded = false});
  final Store store;
  final bool embedded;
  @override
  State<SignInPage> createState() => _SignInPageState();
}

class _SignInPageState extends State<SignInPage> {
  final form = GlobalKey<FormState>();
  final name = TextEditingController();
  final email = TextEditingController();
  final password = TextEditingController();
  bool create = false, remember = true, hidden = true, busy = false;
  String? error;

  Future<void> submit() async {
    if (!form.currentState!.validate()) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      final store = widget.store;
      if (create) {
        await store.register(name.text, email.text, password.text, remember);
      } else {
        await store.signIn(email.text, password.text, remember);
      }
      if (mounted && !widget.embedded) Navigator.pop(context);
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final label = create ? 'Register' : 'Login';
    final body = SafeArea(
      top: false,
      child: ListView(
        children: [
          Container(
            color: Color.lerp(widget.store.color, Colors.white, 0.22),
            padding: EdgeInsets.fromLTRB(
              12,
              MediaQuery.paddingOf(context).top + 25,
              12,
              30,
            ),
            child: Column(
              children: [
                Text(
                  label.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 28,
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 9),
                Text(
                  widget.store.name,
                  style: const TextStyle(color: Colors.white, fontSize: 15),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 30, 16, 16),
            child: Form(
              key: form,
              child: Column(
                children: [
                  Text(
                    create ? 'Create your account' : 'Sign in to your account',
                    style: const TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 24),
                  Container(
                    padding: const EdgeInsets.all(23),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      border: Border.all(color: lineColor),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (create) ...[
                          const FieldTitle('Full name'),
                          TextFormField(
                            controller: name,
                            autofillHints: const [AutofillHints.name],
                            validator: (value) =>
                                (value?.trim().length ?? 0) < 2
                                ? 'Enter a name'
                                : null,
                          ),
                          const SizedBox(height: 14),
                        ],
                        const FieldTitle('Email address'),
                        TextFormField(
                          controller: email,
                          keyboardType: TextInputType.emailAddress,
                          autofillHints: const [AutofillHints.email],
                          decoration: const InputDecoration(
                            hintText: 'name@example.com',
                          ),
                          validator: (value) => !(value ?? '').contains('@')
                              ? 'Enter a valid email'
                              : null,
                        ),
                        const SizedBox(height: 14),
                        const FieldTitle('Password'),
                        TextFormField(
                          controller: password,
                          obscureText: hidden,
                          autofillHints: const [AutofillHints.password],
                          decoration: InputDecoration(
                            suffixIcon: IconButton(
                              tooltip: hidden
                                  ? 'Show password'
                                  : 'Hide password',
                              onPressed: () => setState(() => hidden = !hidden),
                              icon: Icon(
                                hidden
                                    ? Icons.visibility_outlined
                                    : Icons.visibility_off_outlined,
                              ),
                            ),
                          ),
                          onFieldSubmitted: (_) {
                            if (!busy) unawaited(submit());
                          },
                          validator: (value) => (value?.length ?? 0) < 8
                              ? 'Enter at least 8 characters'
                              : null,
                        ),
                        CheckboxListTile(
                          title: const Text('Remember me'),
                          contentPadding: EdgeInsets.zero,
                          value: remember,
                          controlAffinity: ListTileControlAffinity.leading,
                          onChanged: (value) =>
                              setState(() => remember = value ?? false),
                        ),
                        if (error != null)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 10),
                            child: Text(
                              error!,
                              style: TextStyle(
                                color: Theme.of(context).colorScheme.error,
                              ),
                            ),
                          ),
                        FilledButton(
                          onPressed: busy ? null : submit,
                          child: Text(
                            busy
                                ? 'Please wait…'
                                : create
                                ? 'CREATE ACCOUNT'
                                : 'SIGN IN',
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextButton(
                          onPressed: busy
                              ? null
                              : () => setState(() {
                                  create = !create;
                                  error = null;
                                }),
                          child: Text(
                            create
                                ? 'Already have an account? Sign in'
                                : 'Create an account',
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (!widget.embedded)
                    TextButton(
                      onPressed: () => Navigator.pop(context),
                      child: const Text('Back to store'),
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
    return widget.embedded ? body : Scaffold(body: body);
  }

  @override
  void dispose() {
    name.dispose();
    email.dispose();
    password.dispose();
    super.dispose();
  }
}

class FieldTitle extends StatelessWidget {
  const FieldTitle(this.label, {super.key});
  final String label;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 6),
    child: Text(
      label.toUpperCase(),
      style: const TextStyle(
        fontSize: 11,
        fontWeight: FontWeight.w800,
        letterSpacing: 0.8,
      ),
    ),
  );
}

class ProfilePage extends StatelessWidget {
  const ProfilePage({super.key, required this.store});
  final Store store;

  Future<void> edit(BuildContext context) => showDialog<void>(
    context: context,
    builder: (context) => EditProfileDialog(store: store),
  );

  @override
  Widget build(BuildContext context) {
    if (store.user == null) return SignInPage(store: store, embedded: true);
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(17),
          decoration: BoxDecoration(
            color: store.soft,
            borderRadius: BorderRadius.circular(10),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Your profile',
                style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900),
              ),
              const SizedBox(height: 5),
              Text(
                (store.user?['name'] as String? ?? '').isEmpty
                    ? 'Customer'
                    : store.user!['name'] as String,
              ),
              Text(store.user!['email'] as String),
              if ((store.user?['phone'] as String? ?? '').isNotEmpty)
                Text(store.user!['phone'] as String),
            ],
          ),
        ),
        ListTile(
          leading: const Icon(Icons.edit_outlined),
          title: const Text('Edit profile'),
          onTap: () => edit(context),
        ),
        ListTile(
          leading: const Icon(Icons.favorite_border),
          title: const Text('Wishlist'),
          onTap: () => open(context, WishlistPage(store: store)),
        ),
        ListTile(
          leading: const Icon(Icons.receipt_long_outlined),
          title: const Text('Order history'),
          onTap: () => open(context, OrdersPage(store: store)),
        ),
        ListTile(
          leading: Badge(
            isLabelVisible: store.unread > 0,
            label: Text('${store.unread}'),
            child: const Icon(Icons.notifications_outlined),
          ),
          title: const Text('Notifications'),
          onTap: () => open(context, InboxPage(store: store)),
        ),
        ListTile(
          leading: const Icon(Icons.logout),
          title: const Text('Sign out'),
          onTap: () async {
            try {
              await store.signOut();
            } catch (e) {
              if (context.mounted) message(context, e.toString());
            }
          },
        ),
      ],
    );
  }
}

class EditProfileDialog extends StatefulWidget {
  const EditProfileDialog({super.key, required this.store});

  final Store store;

  @override
  State<EditProfileDialog> createState() => _EditProfileDialogState();
}

class _EditProfileDialogState extends State<EditProfileDialog> {
  late final name = TextEditingController(
    text: widget.store.user?['name'] as String? ?? '',
  );
  late final phone = TextEditingController(
    text: widget.store.user?['phone'] as String? ?? '',
  );
  bool busy = false;
  String? error;

  Future<void> save() async {
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await widget.store.editProfile(name.text, phone.text);
      if (mounted) Navigator.pop(context);
    } catch (cause) {
      if (mounted) {
        setState(() {
          busy = false;
          error = cause.toString();
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Edit profile'),
    content: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        TextField(
          controller: name,
          decoration: const InputDecoration(labelText: 'Name'),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: phone,
          keyboardType: TextInputType.phone,
          decoration: const InputDecoration(labelText: 'Phone'),
        ),
        if (error != null)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(
              error!,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          ),
      ],
    ),
    actions: [
      TextButton(
        onPressed: busy ? null : () => Navigator.pop(context),
        child: const Text('Cancel'),
      ),
      FilledButton(onPressed: busy ? null : save, child: const Text('Save')),
    ],
  );

  @override
  void dispose() {
    name.dispose();
    phone.dispose();
    super.dispose();
  }
}

class AccountData extends StatefulWidget {
  const AccountData({
    super.key,
    required this.store,
    required this.path,
    required this.title,
    required this.render,
  });
  final Store store;
  final String path, title;
  final Widget Function(BuildContext context, Json data) render;
  @override
  State<AccountData> createState() => _AccountDataState();
}

class _AccountDataState extends State<AccountData> {
  late Future<Json> data = widget.store.request(widget.path);
  void reload() => setState(() => data = widget.store.request(widget.path));
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(widget.title),
      actions: [
        IconButton(
          tooltip: 'Refresh',
          onPressed: reload,
          icon: const Icon(Icons.refresh),
        ),
      ],
    ),
    body: FutureBuilder<Json>(
      future: data,
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          return Failure(message: snapshot.error.toString(), retry: reload);
        }
        return snapshot.hasData
            ? widget.render(context, snapshot.data!)
            : const Center(child: CircularProgressIndicator());
      },
    ),
  );
}

class WishlistPage extends StatefulWidget {
  const WishlistPage({super.key, required this.store});
  final Store store;
  @override
  State<WishlistPage> createState() => _WishlistPageState();
}

class _WishlistPageState extends State<WishlistPage> {
  late int count = widget.store.savedIds.length;
  @override
  Widget build(BuildContext context) => AccountData(
    key: ValueKey(count),
    store: widget.store,
    path: '/me/wishlist',
    title: 'Wishlist',
    render: (context, data) {
      final items = rows(data['items']);
      if (items.isEmpty) {
        return const EmptyState(
          'Your wishlist is empty',
          Icons.favorite_border,
        );
      }
      return ListView.builder(
        itemCount: items.length,
        itemBuilder: (context, index) {
          final product = items[index];
          return ListTile(
            leading: SizedBox.square(
              dimension: 48,
              child: ProductImage(
                url: product['imageUrl'] as String?,
                store: widget.store,
              ),
            ),
            title: Text(product['title'] as String),
            subtitle: Text(money(product['priceMinor'])),
            onTap: () async {
              await open(
                context,
                ProductPage(
                  store: widget.store,
                  slug: product['slug'] as String,
                ),
              );
              if (mounted) setState(() => count = widget.store.savedIds.length);
            },
            trailing: IconButton(
              tooltip: 'Remove from wishlist',
              icon: const Icon(Icons.favorite),
              onPressed: () async {
                try {
                  await widget.store.toggleSaved(product['id'] as String);
                  if (mounted) {
                    setState(() => count = widget.store.savedIds.length);
                  }
                } catch (e) {
                  if (context.mounted) message(context, e.toString());
                }
              },
            ),
          );
        },
      );
    },
  );
}

String orderRef(String id) => id.length > 8
    ? id.substring(id.length - 8).toUpperCase()
    : id.toUpperCase();
String orderDate(Object? date) => (date?.toString() ?? '').split('T').first;

class OrdersPage extends StatelessWidget {
  const OrdersPage({super.key, required this.store});
  final Store store;
  @override
  Widget build(BuildContext context) => AccountData(
    store: store,
    path: '/me/orders',
    title: 'Order history',
    render: (context, data) {
      final items = rows(data['items']);
      if (items.isEmpty) {
        return const EmptyState(
          'Your orders will appear here',
          Icons.receipt_long_outlined,
        );
      }
      return ListView.separated(
        padding: const EdgeInsets.all(12),
        itemCount: items.length,
        separatorBuilder: (_, _) => const Divider(),
        itemBuilder: (context, index) {
          final item = items[index];
          final id = item['id'] as String;
          return ListTile(
            title: Text('Order ${orderRef(id)}'),
            subtitle: Text(
              '${orderDate(item['dateTime'])}  ·  ${categoryLabel(item['status'] as String)}',
            ),
            trailing: Text(money(item['totalMinor'])),
            onTap: () => open(context, OrderPage(store: store, id: id)),
          );
        },
      );
    },
  );
}

class OrderPage extends StatelessWidget {
  const OrderPage({super.key, required this.store, required this.id});
  final Store store;
  final String id;
  @override
  Widget build(BuildContext context) => AccountData(
    store: store,
    path: '/me/orders/$id',
    title: 'Order ${orderRef(id)}',
    render: (context, data) {
      final shipping = data['shipping'] as Json? ?? {};
      return ListView(
        padding: const EdgeInsets.all(17),
        children: [
          Text(
            categoryLabel(data['status'] as String),
            style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800),
          ),
          Text(orderDate(data['dateTime'])),
          const Divider(),
          for (final row in rows(data['items']))
            ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(row['title'] as String),
              subtitle: Text('Quantity ${row['quantity']}'),
              trailing: Text(
                money(
                  (row['unitPriceMinor'] as int) * (row['quantity'] as int),
                ),
              ),
            ),
          const Divider(),
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('Order total'),
            trailing: Text(money(data['totalMinor'])),
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('Shipping address'),
            subtitle: Text(
              [
                shipping['address'],
                shipping['city'],
                shipping['country'],
              ].whereType<String>().join(', '),
            ),
          ),
        ],
      );
    },
  );
}

class InboxPage extends StatefulWidget {
  const InboxPage({super.key, required this.store});
  final Store store;
  @override
  State<InboxPage> createState() => _InboxPageState();
}

class _InboxPageState extends State<InboxPage> {
  final search = TextEditingController();
  String type = '', state = '';
  int page = 1;
  late Future<Json> inbox = load();
  final selected = <String>{};
  Timer? debounce;

  Future<Json> load() => widget.store.request(
    '/me/notifications',
    query: {
      'search': search.text.trim(),
      'type': type,
      'isRead': state,
      'page': '$page',
    },
  );
  void reload({bool reset = false}) => setState(() {
    if (reset) {
      page = 1;
      selected.clear();
    }
    inbox = load();
  });

  Future<void> action(String command, List<String> ids) async {
    try {
      await widget.store.request(
        '/me/notification-actions/$command',
        method: 'POST',
        body: {'ids': ids},
      );
      if (mounted) reload(reset: true);
      await widget.store.refreshAccount();
    } catch (e) {
      if (mounted) message(context, e.toString());
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Notifications'),
      actions: [
        IconButton(
          tooltip: 'Refresh notifications',
          onPressed: reload,
          icon: const Icon(Icons.refresh),
        ),
      ],
    ),
    body: Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            children: [
              TextField(
                controller: search,
                decoration: const InputDecoration(
                  hintText: 'Search notifications',
                  prefixIcon: Icon(Icons.search),
                ),
                onChanged: (_) {
                  debounce?.cancel();
                  debounce = Timer(
                    const Duration(milliseconds: 350),
                    () => reload(reset: true),
                  );
                },
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      value: type,
                      decoration: const InputDecoration(labelText: 'Type'),
                      items: const [
                        DropdownMenuItem(value: '', child: Text('All')),
                        DropdownMenuItem(
                          value: 'ORDER_UPDATE',
                          child: Text('Orders'),
                        ),
                        DropdownMenuItem(
                          value: 'PAYMENT_STATUS',
                          child: Text('Payments'),
                        ),
                        DropdownMenuItem(
                          value: 'PROMOTION',
                          child: Text('Offers'),
                        ),
                        DropdownMenuItem(
                          value: 'SYSTEM_ALERT',
                          child: Text('System'),
                        ),
                      ],
                      onChanged: (value) {
                        type = value ?? '';
                        reload(reset: true);
                      },
                    ),
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      value: state,
                      decoration: const InputDecoration(labelText: 'Status'),
                      items: const [
                        DropdownMenuItem(value: '', child: Text('All')),
                        DropdownMenuItem(value: 'false', child: Text('Unread')),
                        DropdownMenuItem(value: 'true', child: Text('Read')),
                      ],
                      onChanged: (value) {
                        state = value ?? '';
                        reload(reset: true);
                      },
                    ),
                  ),
                ],
              ),
              if (selected.isNotEmpty)
                Row(
                  children: [
                    Expanded(child: Text('${selected.length} selected')),
                    TextButton(
                      onPressed: () => action('read', selected.toList()),
                      child: const Text('Mark read'),
                    ),
                    TextButton(
                      onPressed: () => action('delete', selected.toList()),
                      child: const Text('Delete'),
                    ),
                  ],
                ),
            ],
          ),
        ),
        Expanded(
          child: FutureBuilder<Json>(
            future: inbox,
            builder: (context, snapshot) {
              if (snapshot.hasError) {
                return Failure(
                  message: snapshot.error.toString(),
                  retry: reload,
                );
              }
              if (!snapshot.hasData) {
                return const Center(child: CircularProgressIndicator());
              }
              final items = rows(snapshot.data!['items']);
              if (items.isEmpty) {
                return const EmptyState(
                  'No notifications found',
                  Icons.notifications_none,
                );
              }
              return ListView(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                children: [
                  for (final item in items)
                    Card(
                      child: ListTile(
                        leading: Checkbox(
                          value: selected.contains(item['id']),
                          onChanged: (checked) {
                            setState(
                              () => checked == true
                                  ? selected.add(item['id'] as String)
                                  : selected.remove(item['id']),
                            );
                          },
                        ),
                        title: Text(
                          item['title'] as String,
                          style: TextStyle(
                            fontWeight: item['isRead'] == true
                                ? FontWeight.normal
                                : FontWeight.bold,
                          ),
                        ),
                        subtitle: Text(item['message'] as String),
                        onTap: item['isRead'] == true
                            ? null
                            : () => action('read', [item['id'] as String]),
                        trailing: PopupMenuButton<String>(
                          tooltip: 'Notification actions',
                          onSelected: (value) =>
                              action(value, [item['id'] as String]),
                          itemBuilder: (_) => const [
                            PopupMenuItem(
                              value: 'read',
                              child: Text('Mark read'),
                            ),
                            PopupMenuItem(
                              value: 'delete',
                              child: Text('Delete'),
                            ),
                          ],
                        ),
                      ),
                    ),
                  if (page > 1 || snapshot.data!['hasMore'] == true)
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        TextButton(
                          onPressed: page > 1
                              ? () {
                                  page--;
                                  reload();
                                }
                              : null,
                          child: const Text('Previous'),
                        ),
                        Text('Page $page'),
                        TextButton(
                          onPressed: snapshot.data!['hasMore'] == true
                              ? () {
                                  page++;
                                  reload();
                                }
                              : null,
                          child: const Text('Next'),
                        ),
                      ],
                    ),
                ],
              );
            },
          ),
        ),
      ],
    ),
  );

  @override
  void dispose() {
    search.dispose();
    debounce?.cancel();
    super.dispose();
  }
}
