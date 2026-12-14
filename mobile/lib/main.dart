import 'dart:async';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import 'store.dart';
import 'shopping.dart';
import 'account.dart';
import 'payment.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(Smartiva(store: Store(await SharedPreferences.getInstance())));
}

class Smartiva extends StatefulWidget {
  const Smartiva({super.key, required this.store});
  final Store store;
  @override
  State<Smartiva> createState() => _SmartivaState();
}

class _SmartivaState extends State<Smartiva> {
  @override
  void initState() {
    super.initState();
    unawaited(widget.store.initialize());
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: widget.store,
    builder: (context, _) {
      final store = widget.store;
      final scheme = ColorScheme.fromSeed(seedColor: store.color).copyWith(
        primary: store.color,
        onPrimary: store.onPrimary,
        secondary: store.accent,
        surface: store.panel,
        onSurface: store.ink,
        surfaceContainerLow: store.page,
        surfaceContainerHighest: store.soft,
        outline: store.border,
      );
      return MaterialApp(
        debugShowCheckedModeBanner: false,
        title: store.name,
        theme: ThemeData(
          colorScheme: scheme,
          scaffoldBackgroundColor: store.page,
          useMaterial3: true,
          brightness: Brightness.light,
          appBarTheme: AppBarTheme(
            backgroundColor: store.panel,
            elevation: 0,
            centerTitle: false,
          ),
          filledButtonTheme: FilledButtonThemeData(
            style: FilledButton.styleFrom(
              backgroundColor: store.color,
              foregroundColor: store.onPrimary,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(store.radius),
              ),
              minimumSize: const Size(0, 47),
            ),
          ),
          inputDecorationTheme: InputDecorationTheme(
            filled: true,
            fillColor: store.panel,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(6)),
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 13,
              vertical: 12,
            ),
          ),
        ),
        home: Shell(key: ValueKey(store.tenant), store: store),
      );
    },
  );
}

class Shell extends StatefulWidget {
  const Shell({super.key, required this.store});
  final Store store;
  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int tab = 0;
  String category = '';

  Store get store => widget.store;
  void openCategories([String name = '']) => setState(() {
    category = name;
    tab = 1;
  });

  void search() => open(context, CatalogPage(store: store, search: true));
  void openInbox() => open(context, InboxPage(store: store));
  void profile() {
    Navigator.of(context).maybePop();
    setState(() => tab = 3);
  }

  Future<void> selectOtherStore() async {
    if (Store.tenantLocked) return;
    final slug = await showDialog<String>(
      context: context,
      builder: (context) => const StoreSlugDialog(),
    );
    if (slug != null && mounted) await store.selectTenant(slug);
  }

  @override
  Widget build(BuildContext context) {
    final store = this.store;
    if (store.loading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (store.error != null) {
      return Scaffold(
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Failure(message: store.error!, retry: store.initialize),
                TextButton(
                  onPressed: selectOtherStore,
                  child: const Text('Choose another store'),
                ),
                TextButton(
                  onPressed: () => store.selectTenant(Store.defaultTenant),
                  child: const Text('Back to the default store'),
                ),
              ],
            ),
          ),
        ),
      );
    }
    return Scaffold(
      appBar: tab == 3 && store.user == null
          ? null
          : AppBar(
              titleSpacing: 0,
              title: Row(
                children: [
                  if (store.logo case final logo?) ...[
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: Image.network(
                        logo,
                        width: 30,
                        height: 30,
                        fit: BoxFit.contain,
                        errorBuilder: (context, error, trace) =>
                            const SizedBox.shrink(),
                      ),
                    ),
                    const SizedBox(width: 8),
                  ],
                  Flexible(
                    child: Text(
                      store.name.toUpperCase(),
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: store.ink,
                        fontSize: 19,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -.65,
                      ),
                    ),
                  ),
                ],
              ),
              bottom: const PreferredSize(
                preferredSize: Size.fromHeight(1),
                child: Divider(height: 1),
              ),
              actions: [
                IconButton(
                  tooltip: 'Search products',
                  onPressed: search,
                  icon: const Icon(Icons.search),
                ),
                IconButton(
                  tooltip: 'Shopping cart',
                  onPressed: () => setState(() => tab = 2),
                  icon: Badge(
                    isLabelVisible: store.count > 0,
                    label: Text('${store.count}'),
                    child: Icon(
                      Icons.shopping_cart_outlined,
                      color: store.color,
                    ),
                  ),
                ),
                const SizedBox(width: 4),
              ],
            ),
      drawer: Drawer(
        child: SafeArea(
          child: ListView(
            padding: const EdgeInsets.symmetric(vertical: 12),
            children: [
              ListTile(
                title: Text(
                  store.name,
                  style: const TextStyle(
                    fontSize: 23,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              ListTile(
                leading: const Icon(Icons.search),
                title: const Text('Search'),
                onTap: () {
                  Navigator.pop(context);
                  search();
                },
              ),
              ListTile(
                leading: const Icon(Icons.grid_view),
                title: const Text('All products'),
                onTap: () {
                  Navigator.pop(context);
                  openCategories();
                },
              ),
              ListTile(
                leading: const Icon(Icons.person_outline),
                title: const Text('Profile'),
                onTap: profile,
              ),
              if (store.user != null)
                ListTile(
                  leading: const Icon(Icons.notifications_outlined),
                  title: const Text('Notifications'),
                  onTap: () {
                    Navigator.pop(context);
                    openInbox();
                  },
                ),
              if (store.supportEmail.isNotEmpty)
                ListTile(
                  leading: const Icon(Icons.help_outline),
                  title: const Text('Contact support'),
                  onTap: () async {
                    final opened = await launchUrl(
                      Uri(scheme: 'mailto', path: store.supportEmail),
                    );
                    if (!opened && context.mounted)
                      message(context, store.supportEmail);
                  },
                ),
              if (!Store.tenantLocked) ...[
                const Divider(),
                const Padding(
                  padding: EdgeInsets.fromLTRB(16, 12, 16, 4),
                  child: Text('Switch store'),
                ),
                for (final entry in {
                  'smartiva': 'Smartiva',
                  'orbit': 'Orbit Electronics',
                }.entries)
                  ListTile(
                    leading: Icon(
                      entry.key == store.tenant
                          ? Icons.check_circle
                          : Icons.storefront_outlined,
                    ),
                    title: Text(entry.value),
                    onTap: () {
                      Navigator.pop(context);
                      if (entry.key != store.tenant) {
                        unawaited(store.selectTenant(entry.key));
                      }
                    },
                  ),
                ListTile(
                  leading: const Icon(Icons.add_business_outlined),
                  title: const Text('Open another store'),
                  onTap: () {
                    Navigator.pop(context);
                    unawaited(selectOtherStore());
                  },
                ),
              ],
            ],
          ),
        ),
      ),
      body: IndexedStack(
        index: tab,
        children: [
          HomePage(store: store, onCategory: openCategories),
          CatalogPage(
            key: ValueKey(category),
            store: store,
            category: category,
            embedded: true,
          ),
          CartPage(store: store),
          ProfilePage(store: store),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: tab,
        height: 64,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        backgroundColor: store.panel,
        indicatorColor: store.soft,
        onDestinationSelected: (index) => setState(() => tab = index),
        destinations: [
          const NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: 'Home',
          ),
          const NavigationDestination(
            icon: Icon(Icons.grid_view),
            label: 'Categories',
          ),
          NavigationDestination(
            icon: Badge(
              isLabelVisible: store.count > 0,
              label: Text('${store.count}'),
              child: const Icon(Icons.shopping_bag_outlined),
            ),
            label: 'Cart',
          ),
          const NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: 'Profile',
          ),
        ],
      ),
    );
  }
}

class StoreSlugDialog extends StatefulWidget {
  const StoreSlugDialog({super.key});

  @override
  State<StoreSlugDialog> createState() => _StoreSlugDialogState();
}

class _StoreSlugDialogState extends State<StoreSlugDialog> {
  final form = GlobalKey<FormState>();
  final input = TextEditingController();

  void submit() {
    if (form.currentState!.validate()) {
      Navigator.pop(context, input.text.trim().toLowerCase());
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Open a store'),
    content: Form(
      key: form,
      child: TextFormField(
        controller: input,
        decoration: const InputDecoration(
          labelText: 'Store slug',
          hintText: 'example-store',
        ),
        onFieldSubmitted: (_) => submit(),
        validator: (value) =>
            RegExp(
              r'^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$',
            ).hasMatch((value ?? '').trim().toLowerCase())
            ? null
            : 'Enter a valid store slug',
      ),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Cancel'),
      ),
      FilledButton(onPressed: submit, child: const Text('Open store')),
    ],
  );

  @override
  void dispose() {
    input.dispose();
    super.dispose();
  }
}
