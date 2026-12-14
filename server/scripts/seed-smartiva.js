const bcrypt = require("bcryptjs");
const platformDb = require("../utills/platform-db");
const { tenantDb } = require("../../shared/tenant-db.cjs");

const productGroups = [
  ["smart-phones", ["smart phone 1.png", "smart phone 2.png", "smart phone 3.png"], [
    ["Apple", "iPhone 15 Pro 128 GB", 999, "6.1-inch OLED, USB-C, titanium frame and 48 MP camera."],
    ["Samsung", "Galaxy S24 256 GB", 799, "120 Hz AMOLED display, 5G and a 50 MP main camera."],
    ["Google", "Pixel 8a 128 GB", 499, "Compact OLED display, seven years of updates and Night Sight."],
    ["OnePlus", "12R 256 GB", 599, "Snapdragon 8 Gen 2, 120 Hz display and 5,500 mAh battery."],
    ["Motorola", "Edge 50 Fusion 256 GB", 389, "Curved pOLED screen, stereo speakers and fast charging."],
    ["Nothing", "Phone (2a) 128 GB", 349, "6.7-inch AMOLED with dual 50 MP rear cameras."],
    ["Samsung", "Galaxy A55 128 GB", 429, "Super AMOLED display, expandable storage and IP67 protection."],
    ["Google", "Pixel 9 128 GB", 799, "6.3-inch Actua display, Tensor G4 and dual rear cameras."],
    ["Apple", "iPhone 15 128 GB", 729, "6.1-inch OLED, USB-C and a 48 MP dual-camera system."],
    ["Xiaomi", "Redmi Note 13 Pro 256 GB", 299, "120 Hz AMOLED display, 200 MP camera and 67 W charging."],
  ]],
  ["computers", ["laptop 1.webp", "laptop 2.webp", "laptop 3.webp", "laptop 4.webp"], [
    ["Lenovo", "Yoga Slim 7 14-inch", 899, "OLED laptop with Ryzen 7, 16 GB RAM and a 1 TB SSD."],
    ["Apple", "MacBook Air M3 13-inch", 1099, "Fanless laptop, Liquid Retina display, 16 GB RAM and 256 GB SSD."],
    ["Acer", "Swift Go 14 OLED", 749, "Core Ultra 5, 16 GB RAM and 512 GB SSD in an aluminum chassis."],
    ["Dell", "Inspiron 14 Plus", 849, "Compact 2.2K laptop with Core Ultra 7 and USB-C charging."],
    ["Framework", "Laptop 13 Ryzen 7", 1189, "Modular aluminum laptop with expansion cards and replaceable parts."],
    ["ASUS", "Zenbook 14 OLED", 999, "2.8K OLED, quiet cooling, 16 GB RAM and all-day design."],
    ["HP", "Pavilion Aero 13", 679, "Lightweight 13-inch Ryzen laptop with 16 GB RAM."],
    ["Lenovo", "ThinkPad E14 Gen 6", 799, "Business notebook with matte display, 16 GB RAM and HDMI."],
    ["MSI", "Modern 15 B13M", 579, "15.6-inch notebook with a Core i5 and a 512 GB SSD."],
    ["Acer", "Nitro V 15 RTX 4050", 899, "144 Hz gaming laptop with dedicated RTX 4050 graphics."],
  ]],
  ["tablets", ["tablet 1 1.png", "tablet 2 1.png", "tablet 3 1.png"], [
    ["Apple", "iPad Air M2 11-inch", 599, "M2 performance, laminated display and Pencil Pro support."],
    ["Samsung", "Galaxy Tab S9 FE", 449, "10.9-inch display, microSD and included S Pen."],
    ["Lenovo", "Tab P12 128 GB", 329, "12.7-inch 3K display with four JBL speakers."],
    ["Xiaomi", "Pad 6 128 GB", 329, "11-inch 144 Hz tablet with Dolby Vision and metal body."],
    ["Apple", "iPad 10th Generation", 349, "10.9-inch tablet with USB-C and landscape front camera."],
    ["Samsung", "Galaxy Tab A9+ 64 GB", 219, "11-inch 90 Hz tablet with quad speakers."],
    ["Lenovo", "Tab M11 128 GB", 189, "11-inch display, pen input and expandable storage."],
    ["OnePlus", "Pad 11.6-inch", 479, "144 Hz display, stereo audio and fast charging."],
  ]],
  ["smart-watches", ["smart watch 1.png", "smart watch 2.png", "smart watch 3.png"], [
    ["Apple", "Watch Series 9 GPS 41 mm", 399, "Always-on display, workout tracking and double-tap control."],
    ["Garmin", "Venu 3S", 449, "Compact GPS watch with sleep coaching and AMOLED display."],
    ["Samsung", "Galaxy Watch6 44 mm", 299, "AMOLED display, workout tracking and Wear OS."],
    ["Fitbit", "Charge 6", 159, "Fitness band with built-in GPS and week-long rated battery."],
    ["Amazfit", "Balance GPS", 229, "Lightweight fitness watch with dual-band GPS and AMOLED display."],
    ["Garmin", "Forerunner 165 Music", 299, "AMOLED running watch with pace tracking and offline music."],
    ["Samsung", "Galaxy Watch7 40 mm", 299, "Compact Wear OS watch with dual-frequency GPS."],
    ["Polar", "Pacer Pro", 289, "GPS training watch with barometer and running metrics."],
  ]],
  ["headphones", ["headphones 1.png", "headphones 2.png", "headphones 3.png"], [
    ["Sony", "WH-1000XM5", 399, "Over-ear wireless noise cancellation and up to 30 hours of battery."],
    ["Bose", "QuietComfort Headphones", 349, "Foldable over-ear Bluetooth headphones with quiet and aware modes."],
    ["Sennheiser", "Momentum 4 Wireless", 349, "Adaptive noise cancellation, 42 mm drivers and long battery life."],
    ["Soundcore", "Space One", 99, "Adaptive noise cancellation and multipoint Bluetooth."],
    ["JBL", "Tune 770NC", 129, "Foldable wireless headphones with adaptive noise cancellation."],
    ["Audio-Technica", "ATH-M50xBT2", 199, "Wireless studio-style monitor headphones with 45 mm drivers."],
    ["Sony", "WH-CH720N", 149, "Lightweight wireless over-ear headphones with adaptive noise cancellation."],
    ["JBL", "Live 770NC", 199, "Over-ear wireless headphones with ambient modes and multipoint."],
  ]],
  ["earbuds", ["earbuds 1.png", "earbuds 2.png", "earbuds 3.png"], [
    ["Apple", "AirPods Pro USB-C", 249, "Noise cancellation, transparency mode and USB-C charging case."],
    ["Sony", "WF-1000XM5", 299, "Compact noise-canceling earbuds with multipoint Bluetooth."],
    ["Samsung", "Galaxy Buds2 Pro", 189, "Compact wireless earbuds with active noise cancellation."],
    ["Nothing", "Ear (a)", 99, "Compact earbuds with noise cancellation and multipoint Bluetooth."],
    ["Soundcore", "Liberty 4 NC", 99, "Adaptive noise cancellation, LDAC and wireless charging."],
    ["Beats", "Studio Buds+", 169, "Wireless earbuds with transparency mode and USB-C case."],
    ["JBL", "Tune Flex", 89, "True wireless earbuds with selectable tips and noise cancellation."],
    ["Google", "Pixel Buds Pro", 199, "Bluetooth earbuds with multipoint and adaptive noise cancellation."],
  ]],
  ["cameras", ["camera 1.png", "camera 2.png", "camera 3.png"], [
    ["Canon", "EOS R50 with 18–45 mm", 699, "APS-C mirrorless kit with 24.2 MP sensor and 4K video."],
    ["Sony", "ZV-E10 with 16–50 mm", 799, "APS-C creator camera with a flip-out screen and USB streaming."],
    ["Fujifilm", "X-S20 Body", 1299, "26 MP mirrorless camera with film simulations and stabilization."],
    ["Nikon", "Z30 with 16–50 mm", 699, "Compact DX kit with 4K video and articulated touchscreen."],
    ["Panasonic", "Lumix G100D Kit", 649, "Micro Four Thirds creator kit with compact zoom and viewfinder."],
    ["GoPro", "HERO12 Black", 399, "Waterproof action camera with stabilized 5.3K capture."],
    ["DJI", "Osmo Action 4", 299, "Action camera with front and rear touchscreens and 4K video."],
    ["Canon", "EOS R100 with 18–45 mm", 479, "Entry-level mirrorless kit with an APS-C sensor and EVF."],
  ]],
  ["accessories", ["mouse 1.png", "mouse 2 1.png", "mouse 3 1.png", "printer 1.png"], [
    ["Logitech", "MX Master 3S", 99, "Quiet wireless productivity mouse with fast scrolling."],
    ["Logitech", "Lift Vertical Mouse", 69, "Vertical ergonomic Bluetooth mouse with quiet switches."],
    ["Razer", "DeathAdder V3", 69, "Wired lightweight gaming mouse with a precise optical sensor."],
    ["Keychron", "M3 Mini Wireless Mouse", 49, "Compact wireless mouse with adjustable polling rate."],
    ["HP", "DeskJet 4155e", 89, "Wi-Fi inkjet printer with scanner and automatic document feeder."],
    ["Canon", "PIXMA TS6420a", 99, "Wireless all-in-one inkjet with automatic duplex printing."],
    ["Epson", "EcoTank ET-2800", 199, "Cartridge-free color printer with refillable ink tanks."],
    ["Brother", "HL-L2405W", 139, "Compact monochrome laser printer with Wi-Fi."],
  ]],
  ["speakers", ["sony speaker image.png", "sony speaker image 1.jpg", "sony speaker image 2.jpg"], [
    ["Sony", "SRS-XE300", 149, "Portable Bluetooth speaker with a water-resistant enclosure."],
    ["JBL", "Flip 6", 129, "Portable two-way Bluetooth speaker with IP67 protection."],
    ["Bose", "SoundLink Flex", 149, "Portable waterproof Bluetooth speaker with position-aware sound."],
    ["Ultimate Ears", "Wonderboom 4", 99, "Compact outdoor speaker with 360-degree sound."],
    ["Marshall", "Emberton II", 169, "Compact Bluetooth speaker with multidirectional sound."],
    ["Soundcore", "Motion+ Bluetooth", 99, "Stereo portable speaker with EQ and USB-C charging."],
    ["JBL", "Charge 5", 179, "Portable waterproof speaker with an integrated power bank."],
    ["Sony", "SRS-XB100", 59, "Small Bluetooth speaker with carrying strap and USB-C charging."],
  ]],
];

const stores = [
  { slug: "smartiva", name: "Smartiva", themeColor: "#0B5ED7", coupon: "SMART10", prefix: "smartiva", groups: [0, 1, 2, 3, 4] },
  { slug: "orbit", name: "Orbit Electronics", themeColor: "#5B3BB8", prefix: "orbit", groups: [4, 5, 6, 7, 8] },
];
const slugify = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function seed() {
  if (process.env.SMARTIVA_DEMO !== "1") throw new Error("Set SMARTIVA_DEMO=1 to seed demonstration data");
  const password = await bcrypt.hash("SmartivaDemo123!", 12);
  for (const store of stores) {
    const info = { name: store.name, themeColor: store.themeColor, demoCoupon: store.coupon ?? null };
    const tenant = await platformDb.tenant.upsert({
      where: { slug: store.slug },
      update: {},
      create: { slug: store.slug, ...info },
    });
    if (tenant.brandProfile === null) {
      const orbit = store.slug === "orbit";
      await platformDb.tenant.update({ where: { id: tenant.id }, data: {
        logo: orbit ? "/branding/orbit.png" : "/branding/smartiva.png",
        brandProfile: orbit ? {
          preset: "orbit", tagline: "Sound, gear and accessories",
          heroTitle: "Find your frequency.",
          heroDescription: "Explore personal audio, cameras and the everyday gear that keeps you connected.",
          searchPlaceholder: "Search audio, cameras and more",
          heroImage: "/sony speaker image.png",
        } : {
          preset: "studio", tagline: "Everyday tech. Better choices.",
          heroTitle: "Upgrade your everyday.",
          heroDescription: "Discover phones, computers and wearables selected for work, play, and everything in between.",
          searchPlaceholder: "Search phones, laptops and more",
          heroImage: "/watch for banner.png",
        },
      } });
    }
    if (store.coupon && tenant.demoCoupon === null) {
      await platformDb.tenant.update({ where: { id: tenant.id }, data: { demoCoupon: store.coupon } });
    }
    const db = tenantDb(platformDb, tenant.id);
    const merchantId = `${store.prefix}-demo-merchant`;
    await db.merchant.upsert({
      where: { id: merchantId }, update: {},
      create: { id: merchantId, name: store.name, description: "Demo electronics retailer", status: "ACTIVE" },
    });
    const seededProducts = [];
    for (const group of store.groups) {
      const [name, images, products] = productGroups[group];
      await db.category.upsert({
        where: { tenantId_name: { tenantId: tenant.id, name } },
        update: {},
        create: { name },
      });
      const category = await db.category.findFirstOrThrow({ where: { name } });
      for (const [index, [manufacturer, title, price, description]] of products.entries()) {
        const slug = slugify(`${manufacturer}-${title}`);
        const id = `${store.prefix}-demo-${slug}`;
        const stockQuantity = (index + group) % 8 === 6 ? 0 : 7 + index * 2;
        await db.product.upsert({
          where: { id }, update: {},
          create: {
            id, slug, title: `${manufacturer} ${title}`, price, description, manufacturer,
            rating: index % 4 === 3 ? 4 : 5, inStock: Number(stockQuantity > 0), stockQuantity,
            categoryId: category.id, merchantId, mainImage: images[index % images.length],
          },
        });
        if (index < 2) {
          await db.image.upsert({
            where: { imageID: `${id}-detail` },
            update: {},
            create: { imageID: `${id}-detail`, productID: id, image: images[(index + 1) % images.length] },
          });
        }
        if (stockQuantity) seededProducts.push({ id, price, title: `${manufacturer} ${title}` });
      }
    }
    const entries = [
      ["customer", "shopper@smartiva.demo", "Dina Mostafa", "user"],
      ["admin", "admin@smartiva.demo", `${store.name} Admin`, "admin"],
    ];
    if (store.slug === "smartiva") entries.push(["platform", "owner@smartiva.demo", "Smartiva Platform", "platform_owner"]);
    for (const [, email, name, role] of entries) {
      await db.user.upsert({
        where: { tenantId_email: { tenantId: tenant.id, email } }, update: {},
        create: { email, role, name, password, phone: "01055501000" },
      });
    }
    const customer = await db.user.findFirstOrThrow({ where: { email: "shopper@smartiva.demo" } });
    for (const [index, status] of ["delivered", "processing", "canceled"].entries()) {
      const product = seededProducts[index + 2];
      const id = `${store.prefix}-demo-order-${index + 1}`;
      await db.customer_order.upsert({
        where: { id }, update: {},
        create: {
          id, userId: customer.id, status, dateTime: new Date(Date.now() - (index + 1) * 86400000 * 2),
          name: "Dina", lastname: "Mostafa", phone: "01055501000", email: customer.email,
          company: "", adress: "14 Garden Avenue", apartment: "6B", city: "Cairo",
          country: "Egypt", postalCode: "11511", total: product.price + 5,
          paidTotalMinor: (product.price + 5) * 100,
        },
      });
      await db.customer_order_product.upsert({
        where: { id: `${id}-item` }, update: {},
        create: { id: `${id}-item`, productId: product.id, customerOrderId: id, quantity: 1,
          titleSnapshot: product.title, unitPriceMinor: product.price * 100 },
      });
      await db.notification.upsert({
        where: { id: `${id}-notice` }, update: {},
        create: { id: `${id}-notice`, userId: customer.id, type: "ORDER_UPDATE",
          title: `Order ${status}`, message: `Your order for ${product.title} is ${status}.`,
          isRead: index === 1, metadata: { orderId: id } },
      });
    }
    for (const { id: productId } of seededProducts.slice(0, 3)) {
      await db.wishlist.upsert({
        where: { tenantId_userId_productId: { tenantId: tenant.id, userId: customer.id, productId } },
        update: {}, create: { userId: customer.id, productId },
      });
    }
    console.log(`${tenant.slug}: ${await db.product.count()} products ready`);
  }
}

seed().catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => platformDb.$disconnect());
