# JEE Master

Public website frontend for the JEE preparation app.

## Private question bank

The full question-bank extraction and source-processing scripts remain in the separate private repository. This public repository contains only the app frontend and one small sample question file.

To use a private question bank, open the app and import the JSON file from your device. The app stores the imported questions in this browser's IndexedDB. The file is not uploaded to this website and does not automatically sync to other devices.

## Deploy

GitHub Actions deploys this repository to GitHub Pages on pushes to `main`. In repository Settings → Pages, select **GitHub Actions** as the build and deployment source if GitHub asks for it.


## Rollback baseline

The application source is intentionally restored to the JEE PRE APK build 20 baseline (`d06fae67e22ebf4637aaf9cfd92f71b0cd16c70b`).
