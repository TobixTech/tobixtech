# UniBix mobile

Both Expo projects live on this repository’s main branch. Use the folder for the platform you are building. Each contains its own package lock, app configuration, tests and native build settings. Keep shared feature changes in sync across the two folders until the platform differences are unified.

| Folder | Imported version | Original local Git revision |
| --- | --- | --- |
| [android](android) | 1.7.2, Android Build 29 | 8d5e078aa865c7b2d59f497fa2486e4ef5d77fc2 |
| [ios](ios) | 1.7.2, iOS build 3 source | 41107e383292278beba0a1dfbd41be568e7da1b7 |

These are complete source snapshots. The iOS folder retains the Android template inherited from the Expo project. Use mobile/android for Android releases. Expo generates the iOS native project during prebuild. Version fields in app.json and the native Android Gradle configuration take priority over historical release notes.

## Work locally

Install the website dependencies once at the repository root with pnpm install --frozen-lockfile. In either mobile folder, run the following commands with Node 24.

```sh
npm ci
npm run typecheck
npm run test:integration -- ../..
```

The live backend is at the repository root. The website and backend folders inside each mobile project are historical fixtures for integration tests. Editing those copies does not update the live API.

## Distribution

A push to main builds the website and API. It does not create an APK, update TestFlight or change what students can download. Build with the Expo project for UniBix and the platform-specific eas.json. Supply the public client configuration through the build environment. Keep Android services configuration, signing keys, Apple provisioning and service credentials outside Git.

For an Android update, verify that its version code is higher than the current published one. Sign on a trusted machine with the original release identity, compare certificate fingerprints and test an in-place upgrade before publication. For iOS, use a unique Apple build number, provisioning and TestFlight.
