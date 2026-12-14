import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'account.dart';
import 'payment.dart';
import 'store.dart';

const surface = Color(0xfff7f7fc);
const canvasBlue = Color(0xffeef2fe);
const lineColor = Color(0xffd9deea);

Future<T?> open<T>(BuildContext context, Widget child) =>
    Navigator.of(context).push<T>(MaterialPageRoute(builder: (_) => child));

void message(BuildContext context, String text) {
  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
}

String categoryLabel(String value) => value
    .split('-')
    .map(
      (word) => word.isEmpty ? word : word[0].toUpperCase() + word.substring(1),
    )
    .join(' ');

IconData categoryIcon(String category) => switch (category) {
  'smart-phones' => Icons.phone_iphone,
  'tablets' => Icons.tablet_mac,
  'computers' => Icons.laptop_mac,
  'smart-watches' => Icons.watch_outlined,
  'cameras' => Icons.photo_camera_outlined,
  'headphones' => Icons.headphones,
  'earbuds' => Icons.earbuds_outlined,
  'speakers' => Icons.speaker_outlined,
  _ => Icons.mouse_outlined,
};

class Failure extends StatelessWidget {
  const Failure({super.key, required this.message, required this.retry});
  final String message;
  final VoidCallback retry;
  @override
  Widget build(BuildContext context) => Center(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Icon(Icons.cloud_off_outlined, size: 36),
        const SizedBox(height: 8),
        Text(message, textAlign: TextAlign.center),
        const SizedBox(height: 10),
        OutlinedButton(onPressed: retry, child: const Text('Try again')),
      ],
    ),
  );
}

class EmptyState extends StatelessWidget {
  const EmptyState(this.label, this.icon, {super.key});
  final String label;
  final IconData icon;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 44, horizontal: 16),
    child: Center(
      child: Column(
        children: [
          Icon(icon, size: 42, color: Colors.blueGrey),
          const SizedBox(height: 12),
          Text(
            label,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 16),
          ),
        ],
      ),
    ),
  );
}

class ProductImage extends StatelessWidget {
  const ProductImage({
    super.key,
    required this.url,
    required this.store,
    this.fit = BoxFit.contain,
  });
  final String? url;
  final Store store;
  final BoxFit fit;
  @override
  Widget build(BuildContext context) {
    final path = url?.startsWith('/') == true
        ? url!
        : '/product_placeholder.jpg';
    return Image.network(
      '$apiRoot$path',
      fit: fit,
      headers: path.startsWith('/api/') ? {'X-Tenant-ID': store.tenant} : null,
      errorBuilder: (_, _, _) => const Center(
        child: Icon(Icons.image_not_supported_outlined, color: Colors.blueGrey),
      ),
      frameBuilder: (context, child, frame, loaded) => frame == null && !loaded
          ? const Center(
              child: SizedBox.square(
                dimension: 18,
                child: CircularProgressIndicator(strokeWidth: 2),
              ),
            )
          : child,
    );
  }
}

class ProductCard extends StatelessWidget {
  const ProductCard({super.key, required this.product, required this.store});
  final Json product;
  final Store store;
  @override
  Widget build(BuildContext context) {
    final title = product['title'] as String;
    final available = product['available'] == true;
    return Material(
      color: Colors.white,
      shape: RoundedRectangleBorder(
        side: const BorderSide(color: lineColor),
        borderRadius: BorderRadius.circular(10),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => open(
          context,
          ProductPage(store: store, slug: product['slug'] as String),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: ColoredBox(
                color: canvasBlue,
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: ProductImage(
                    url: product['imageUrl'] as String?,
                    store: store,
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 9, 8, 4),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 13.5,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      const Icon(
                        Icons.star_rounded,
                        color: Color(0xffb98a06),
                        size: 16,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        '${product['rating'] ?? 0}.0',
                        style: const TextStyle(fontSize: 12),
                      ),
                      if (!available)
                        const Expanded(
                          child: Text(
                            'Out of stock',
                            textAlign: TextAlign.end,
                            maxLines: 1,
                            style: TextStyle(fontSize: 10),
                          ),
                        ),
                    ],
                  ),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Flexible(
                        child: Text(
                          money(product['priceMinor']),
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            color: store.color,
                          ),
                        ),
                      ),
                      IconButton(
                        tooltip: 'Add $title to cart',
                        visualDensity: VisualDensity.compact,
                        color: store.color,
                        onPressed: available
                            ? () {
                                try {
                                  store.add(product);
                                  message(context, 'Added to your cart');
                                } catch (e) {
                                  message(context, e.toString());
                                }
                              }
                            : null,
                        icon: const Icon(Icons.add_shopping_cart, size: 21),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class HomePage extends StatefulWidget {
  const HomePage({super.key, required this.store, required this.onCategory});
  final Store store;
  final ValueChanged<String> onCategory;
  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  late Future<List<Json>> data;
  Store get store => widget.store;
  @override
  void initState() {
    super.initState();
    load();
  }

  void load() => data = Future.wait([
    store.request('/categories'),
    store.request('/products', query: {'limit': '4', 'stock': 'available'}),
  ]);

  @override
  Widget build(BuildContext context) => FutureBuilder<List<Json>>(
    future: data,
    builder: (context, snapshot) {
      final categoryItems = rows(snapshot.data?.first['items']);
      final featured = rows(snapshot.data?.last['items']);
      final shortcuts = [...categoryItems]
        ..sort((a, b) {
          const order = ['smart-phones', 'tablets', 'accessories', 'computers'];
          int rank(Json item) {
            final position = order.indexOf(item['name'] as String);
            return position < 0 ? order.length : position;
          }

          return rank(a).compareTo(rank(b));
        });
      return RefreshIndicator(
        onRefresh: () async {
          setState(load);
          try {
            await data;
          } catch (_) {}
        },
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            Container(
              constraints: const BoxConstraints(minHeight: 390),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    Color.lerp(store.color, Colors.black, 0.18)!,
                    Color.lerp(store.color, Colors.white, 0.08)!,
                  ],
                ),
              ),
              padding: const EdgeInsets.fromLTRB(17, 64, 17, 60),
              alignment: Alignment.centerLeft,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'THE PRODUCT OF THE FUTURE',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 23,
                      fontWeight: FontWeight.w800,
                      height: 1.15,
                    ),
                  ),
                  const SizedBox(height: 13),
                  const Text(
                    'Experience the next generation of wearable technology. Precision engineering meets sophisticated design in our latest flagship series.',
                    style: TextStyle(
                      fontSize: 16,
                      height: 1.46,
                      color: Color(0xffe7eeff),
                    ),
                  ),
                  const SizedBox(height: 18),
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: store.color,
                        ),
                        onPressed: () {
                          if (featured.isEmpty) {
                            widget.onCategory('');
                            return;
                          }
                          open(
                            context,
                            ProductPage(
                              store: store,
                              slug: featured.first['slug'] as String,
                            ),
                          );
                        },
                        child: const Text('BUY NOW'),
                      ),
                      OutlinedButton(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: Colors.white,
                          side: const BorderSide(color: Colors.white),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(7),
                          ),
                        ),
                        onPressed: () => widget.onCategory(''),
                        child: const Text('LEARN MORE'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            ColoredBox(
              color: Color.lerp(store.color, Colors.black, 0.22)!,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 26, 16, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'BROWSE CATEGORIES',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 22,
                        letterSpacing: 2.4,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 18),
                    if (shortcuts.isNotEmpty)
                      Row(
                        children: [
                          for (final item in shortcuts.take(3))
                            Expanded(
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 3,
                                ),
                                child: Material(
                                  color: Colors.white.withValues(alpha: 0.12),
                                  borderRadius: BorderRadius.circular(8),
                                  child: InkWell(
                                    borderRadius: BorderRadius.circular(8),
                                    onTap: () => widget.onCategory(
                                      item['name'] as String,
                                    ),
                                    child: Padding(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 3,
                                        vertical: 17,
                                      ),
                                      child: Column(
                                        children: [
                                          Icon(
                                            categoryIcon(
                                              item['name'] as String,
                                            ),
                                            color: Colors.white,
                                          ),
                                          const SizedBox(height: 11),
                                          Text(
                                            categoryLabel(
                                              item['name'] as String,
                                            ),
                                            textAlign: TextAlign.center,
                                            style: const TextStyle(
                                              color: Colors.white,
                                              fontSize: 12,
                                            ),
                                            maxLines: 1,
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                        ],
                      )
                    else if (snapshot.connectionState ==
                        ConnectionState.waiting)
                      const Center(
                        child: CircularProgressIndicator(color: Colors.white),
                      )
                    else if (snapshot.hasError)
                      TextButton(
                        onPressed: () => setState(load),
                        child: const Text(
                          'Retry categories',
                          style: TextStyle(color: Colors.white),
                        ),
                      ),
                  ],
                ),
              ),
            ),
            ValueListenableBuilder(
              valueListenable: store.recommendationsVersion,
              builder: (context, version, _) => RecommendationRail(
                key: ValueKey(version),
                store: store,
                ids: store.recent,
                heading: store.recent.isEmpty
                    ? 'Featured products'
                    : 'Recommended for you',
              ),
            ),
          ],
        ),
      );
    },
  );
}

class RecommendationRail extends StatefulWidget {
  const RecommendationRail({
    super.key,
    required this.store,
    required this.ids,
    required this.heading,
  });
  final Store store;
  final List<String> ids;
  final String heading;
  @override
  State<RecommendationRail> createState() => _RecommendationRailState();
}

class _RecommendationRailState extends State<RecommendationRail> {
  late final Future<Json> data = widget.store.request(
    '/recommendations',
    query: {'seeds': widget.ids.join(',')},
  );
  @override
  Widget build(BuildContext context) => FutureBuilder<Json>(
    future: data,
    builder: (context, snapshot) {
      final items = rows(snapshot.data?['items']);
      if (items.isEmpty) return const SizedBox.shrink();
      return Padding(
        padding: const EdgeInsets.fromLTRB(15, 24, 0, 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              widget.heading,
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 12),
            SizedBox(
              height: 205,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: items.length,
                padding: const EdgeInsets.only(right: 15),
                separatorBuilder: (_, _) => const SizedBox(width: 10),
                itemBuilder: (context, i) => SizedBox(
                  width: 153,
                  child: ProductCard(product: items[i], store: widget.store),
                ),
              ),
            ),
          ],
        ),
      );
    },
  );
}

class CatalogPage extends StatefulWidget {
  const CatalogPage({
    super.key,
    required this.store,
    this.category = '',
    this.search = false,
    this.embedded = false,
  });
  final Store store;
  final String category;
  final bool search;
  final bool embedded;
  @override
  State<CatalogPage> createState() => _CatalogPageState();
}

class _CatalogPageState extends State<CatalogPage> {
  final input = TextEditingController();
  late final Future<Json> categories = widget.store.request('/categories');
  late String category = widget.category;
  String q = '', stock = '', sort = 'featured';
  double maxPrice = 2000, rating = 0;
  bool busy = true;
  Object? error;
  int page = 1, total = 0, revision = 0;
  List<Json> items = [];
  Timer? debounce;

  static const sorts = {
    'featured': 'Featured',
    'priceAsc': 'Price low to high',
    'priceDesc': 'Price high to low',
    'titleAsc': 'Name A–Z',
    'titleDesc': 'Name Z–A',
  };

  @override
  void initState() {
    super.initState();
    unawaited(load());
  }

  Future<void> load({bool next = false}) async {
    final latest = ++revision;
    final target = next ? page + 1 : 1;
    setState(() {
      busy = true;
      error = null;
      if (!next) items = [];
    });
    try {
      final result = await widget.store.request(
        '/products',
        query: {
          'category': category,
          'q': q,
          'stock': stock,
          'sort': sort,
          'maxPrice': maxPrice.round().toString(),
          'minRating': rating.round().toString(),
          'page': '$target',
        },
      );
      if (!mounted || latest != revision) return;
      setState(() {
        items = [...items, ...rows(result['items'])];
        total = result['total'] as int;
        page = target;
      });
    } catch (e) {
      if (mounted && latest == revision) setState(() => error = e);
    } finally {
      if (mounted && latest == revision) setState(() => busy = false);
    }
  }

  Future<void> filter() async {
    var localStock = stock;
    var localPrice = maxPrice;
    var localRating = rating;
    final apply = await showModalBottomSheet<bool>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setModal) => SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Filters',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 23),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: localStock,
                  decoration: const InputDecoration(labelText: 'Availability'),
                  items: const [
                    DropdownMenuItem(
                      value: '',
                      child: Text('Any availability'),
                    ),
                    DropdownMenuItem(
                      value: 'available',
                      child: Text('In stock'),
                    ),
                    DropdownMenuItem(
                      value: 'unavailable',
                      child: Text('Out of stock'),
                    ),
                  ],
                  onChanged: (value) =>
                      setModal(() => localStock = value ?? ''),
                ),
                const SizedBox(height: 12),
                Text('Maximum price: ${money(localPrice * 100)}'),
                Slider(
                  value: localPrice,
                  max: 2000,
                  divisions: 40,
                  onChanged: (value) => setModal(() => localPrice = value),
                ),
                Text('Minimum rating: ${localRating.round()} stars'),
                Slider(
                  value: localRating,
                  max: 5,
                  divisions: 5,
                  onChanged: (value) => setModal(() => localRating = value),
                ),
                Row(
                  children: [
                    TextButton(
                      onPressed: () => setModal(() {
                        localStock = '';
                        localPrice = 2000;
                        localRating = 0;
                      }),
                      child: const Text('Reset'),
                    ),
                    const Spacer(),
                    FilledButton(
                      onPressed: () => Navigator.pop(context, true),
                      child: const Text('Apply filters'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
    if (apply == true && mounted) {
      stock = localStock;
      maxPrice = localPrice;
      rating = localRating;
      await load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final list = CustomScrollView(
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(15, 13, 15, 9),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Home  ›  ${category.isEmpty ? 'All Products' : categoryLabel(category)}',
                  style: TextStyle(
                    color: widget.store.color,
                    fontWeight: FontWeight.w600,
                    fontSize: 12,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  widget.search
                      ? 'Search products'
                      : category.isEmpty
                      ? 'Premium Electronics'
                      : categoryLabel(category),
                  style: const TextStyle(
                    fontSize: 23,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                if (widget.search)
                  Padding(
                    padding: const EdgeInsets.only(top: 14),
                    child: TextField(
                      controller: input,
                      autofocus: true,
                      textInputAction: TextInputAction.search,
                      decoration: const InputDecoration(
                        hintText: 'Search electronics',
                        prefixIcon: Icon(Icons.search),
                      ),
                      onSubmitted: (value) {
                        debounce?.cancel();
                        q = value.trim();
                        unawaited(load());
                      },
                      onChanged: (value) {
                        debounce?.cancel();
                        debounce = Timer(const Duration(milliseconds: 350), () {
                          q = value.trim();
                          if (mounted) unawaited(load());
                        });
                      },
                    ),
                  ),
                if (!widget.search)
                  FutureBuilder<Json>(
                    future: categories,
                    builder: (context, snapshot) {
                      final names = rows(snapshot.data?['items']);
                      if (names.isEmpty) return const SizedBox(height: 7);
                      return SizedBox(
                        height: 48,
                        child: ListView(
                          scrollDirection: Axis.horizontal,
                          children: [
                            for (final label in [
                              '',
                              ...names.map((item) => item['name'] as String),
                            ])
                              Padding(
                                padding: const EdgeInsets.only(right: 6),
                                child: ChoiceChip(
                                  label: Text(
                                    label.isEmpty
                                        ? 'All'
                                        : categoryLabel(label),
                                  ),
                                  selected: category == label,
                                  onSelected: (_) {
                                    category = label;
                                    unawaited(load());
                                  },
                                ),
                              ),
                          ],
                        ),
                      );
                    },
                  ),
                Row(
                  children: [
                    OutlinedButton.icon(
                      onPressed: filter,
                      icon: const Icon(Icons.filter_list),
                      label: const Text('Filters'),
                    ),
                    const SizedBox(width: 9),
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 9),
                        decoration: BoxDecoration(
                          border: Border.all(color: lineColor),
                          borderRadius: BorderRadius.circular(7),
                        ),
                        child: DropdownButtonHideUnderline(
                          child: DropdownButton<String>(
                            value: sort,
                            isExpanded: true,
                            items: sorts.entries
                                .map(
                                  (entry) => DropdownMenuItem(
                                    value: entry.key,
                                    child: Text(
                                      'Sort by: ${entry.value}',
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(fontSize: 13),
                                    ),
                                  ),
                                )
                                .toList(),
                            onChanged: (value) {
                              sort = value!;
                              unawaited(load());
                            },
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        if (items.isNotEmpty)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(15, 8, 15, 4),
            sliver: SliverGrid.builder(
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                crossAxisSpacing: 11,
                mainAxisSpacing: 11,
                mainAxisExtent: 228,
              ),
              itemCount: items.length,
              itemBuilder: (context, index) =>
                  ProductCard(product: items[index], store: widget.store),
            ),
          ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.all(13),
            child: error != null
                ? Failure(message: error.toString(), retry: load)
                : busy
                ? const Center(
                    child: Padding(
                      padding: EdgeInsets.all(18),
                      child: CircularProgressIndicator(),
                    ),
                  )
                : items.isEmpty
                ? const EmptyState('No matching products', Icons.search_off)
                : items.length < total
                ? Center(
                    child: OutlinedButton(
                      onPressed: () => load(next: true),
                      child: const Text('Load more'),
                    ),
                  )
                : const SizedBox.shrink(),
          ),
        ),
      ],
    );
    return widget.embedded
        ? list
        : Scaffold(
            appBar: AppBar(title: const Text('Search')),
            body: list,
          );
  }

  @override
  void dispose() {
    input.dispose();
    debounce?.cancel();
    super.dispose();
  }
}

class ProductPage extends StatefulWidget {
  const ProductPage({super.key, required this.store, required this.slug});
  final Store store;
  final String slug;
  @override
  State<ProductPage> createState() => _ProductPageState();
}

class _ProductPageState extends State<ProductPage> {
  late Future<Json> data;
  int quantity = 1, imageIndex = 0;
  @override
  void initState() {
    super.initState();
    load();
  }

  void load() {
    data = widget.store
        .request('/products/${Uri.encodeComponent(widget.slug)}')
        .then((product) {
          if (mounted && widget.store.tenant == product['store']) {
            widget.store.viewProduct(product['id'] as String);
          }
          if (mounted && product['store'] == null) {
            widget.store.viewProduct(product['id'] as String);
          }
          return product;
        });
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(widget.store.name.toUpperCase())),
    body: FutureBuilder<Json>(
      future: data,
      builder: (context, snapshot) {
        final product = snapshot.data;
        if (snapshot.hasError) {
          return Failure(
            message: snapshot.error.toString(),
            retry: () => setState(load),
          );
        }
        if (product == null) {
          return const Center(child: CircularProgressIndicator());
        }
        final gallery = (product['gallery'] as List).cast<String>();
        final id = product['id'] as String;
        final available = product['available'] == true;
        return ListenableBuilder(
          listenable: widget.store,
          builder: (context, _) => ListView(
            children: [
              Padding(
                padding: const EdgeInsets.all(15),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: ColoredBox(
                        color: canvasBlue,
                        child: SizedBox(
                          height: 280,
                          width: double.infinity,
                          child: Padding(
                            padding: const EdgeInsets.all(18),
                            child: ProductImage(
                              url: gallery[imageIndex],
                              store: widget.store,
                            ),
                          ),
                        ),
                      ),
                    ),
                    if (gallery.length > 1)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        child: Wrap(
                          spacing: 7,
                          children: [
                            for (var i = 0; i < gallery.length; i++)
                              InkWell(
                                onTap: () => setState(() => imageIndex = i),
                                child: Container(
                                  width: 50,
                                  height: 50,
                                  decoration: BoxDecoration(
                                    border: Border.all(
                                      color: i == imageIndex
                                          ? widget.store.color
                                          : lineColor,
                                    ),
                                    borderRadius: BorderRadius.circular(6),
                                  ),
                                  child: ProductImage(
                                    url: gallery[i],
                                    store: widget.store,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    const SizedBox(height: 12),
                    Text(
                      product['title'] as String,
                      style: const TextStyle(
                        fontSize: 25,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      money(product['priceMinor']),
                      style: TextStyle(
                        fontSize: 25,
                        fontWeight: FontWeight.w900,
                        color: widget.store.color,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '★ ${product['rating']}   •   ${available ? 'In stock' : 'Out of stock'}',
                      style: const TextStyle(fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      product['description'] as String,
                      style: const TextStyle(height: 1.5, fontSize: 15),
                    ),
                    const SizedBox(height: 13),
                    Row(
                      children: [
                        StepperControl(
                          value: quantity,
                          decrease: quantity > 1
                              ? () => setState(() => quantity--)
                              : null,
                          increase:
                              quantity <
                                      (product['stockQuantity'] as int? ??
                                          20) &&
                                  quantity < 20
                              ? () => setState(() => quantity++)
                              : null,
                        ),
                        const Spacer(),
                        IconButton(
                          tooltip: 'Copy product link',
                          onPressed: () async {
                            await Clipboard.setData(
                              ClipboardData(
                                text: '$apiRoot/product/${widget.slug}',
                              ),
                            );
                            if (context.mounted) {
                              message(context, 'Product link copied');
                            }
                          },
                          icon: const Icon(Icons.share_outlined),
                        ),
                        IconButton(
                          tooltip: 'Save to wishlist',
                          onPressed: () async {
                            if (widget.store.user == null) {
                              await open(
                                context,
                                SignInPage(store: widget.store),
                              );
                            }
                            if (widget.store.user == null) return;
                            try {
                              await widget.store.toggleSaved(id);
                            } catch (e) {
                              if (context.mounted) {
                                message(context, e.toString());
                              }
                            }
                          },
                          icon: Icon(
                            widget.store.savedIds.contains(id)
                                ? Icons.favorite
                                : Icons.favorite_border,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: available
                                ? () {
                                    try {
                                      widget.store.add(
                                        product,
                                        quantity: quantity,
                                      );
                                      message(context, 'Added to your cart');
                                    } catch (e) {
                                      message(context, e.toString());
                                    }
                                  }
                                : null,
                            child: const Text('Add to cart'),
                          ),
                        ),
                        const SizedBox(width: 9),
                        Expanded(
                          child: FilledButton(
                            onPressed: available
                                ? () => open(
                                    context,
                                    CheckoutPage(
                                      store: widget.store,
                                      items: [
                                        {'productId': id, 'quantity': quantity},
                                      ],
                                      removeFromCart: false,
                                    ),
                                  )
                                : null,
                            child: const Text('Buy now'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              RecommendationRail(
                store: widget.store,
                ids: [id],
                heading: 'Similar products',
              ),
            ],
          ),
        );
      },
    ),
  );
}

class StepperControl extends StatelessWidget {
  const StepperControl({
    super.key,
    required this.value,
    this.decrease,
    this.increase,
  });
  final int value;
  final VoidCallback? decrease;
  final VoidCallback? increase;
  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: surface,
      borderRadius: BorderRadius.circular(18),
      border: Border.all(color: lineColor),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        IconButton(
          tooltip: 'Decrease quantity',
          onPressed: decrease,
          visualDensity: VisualDensity.compact,
          icon: const Icon(Icons.remove, size: 17),
        ),
        Text('$value', style: const TextStyle(fontWeight: FontWeight.bold)),
        IconButton(
          tooltip: 'Increase quantity',
          onPressed: increase,
          visualDensity: VisualDensity.compact,
          icon: const Icon(Icons.add, size: 17),
        ),
      ],
    ),
  );
}
