# Smartiva Flutter client

The app loads the selected tenant's logo, color palette, hero, and search text from the shared storefront API. Run the Docker stack in the repository root before launching an emulator.

```sh
flutter pub get
flutter run --dart-define=STORE_SLUG=smartiva
flutter run --dart-define=STORE_SLUG=orbit --dart-define=STORE_LOCK=true
```

Set `API_URL` for a deployed endpoint. Use `STORE_LOCK=true` to hide tenant switching in a dedicated mobile build. On supported debug emulators the app defaults to the local Docker port. For launcher names and signing, follow the [native build options](../docs/BRANDING.md#dedicated-mobile-builds).

```sh
flutter analyze
flutter test
flutter drive --driver test_driver/integration.dart --target integration_test/branding_test.dart -d <device-id>
```
